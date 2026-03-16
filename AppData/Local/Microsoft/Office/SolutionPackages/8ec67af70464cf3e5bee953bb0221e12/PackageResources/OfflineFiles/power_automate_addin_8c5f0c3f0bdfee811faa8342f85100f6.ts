/*
 * Copyright (c) Microsoft Corporation. All rights reserved. Licensed under the MIT license.
 * See LICENSE in the project root for license information.
 */
//// <reference types="@types/office-js" />
 
import { getFlight } from "./utils/flights";
import { InvocationProperties, getTaskPaneState } from "./utils/office_js_shim";
import { loadFlowWidget } from "./widgets/load_flow_widget";
import { FLOW_ENDPOINT, GRAPH_ENDPOINT, getGraphAccessToken, getMakeEndpointForToken, getPowerAutomateAccessToken, parseToken } from "./widgets/utils/token_utils";
import { sampleToTemplateId } from "./utils/sample_to_template_id";
import { IntegrationsLogger } from '@ppux/powerautomate-external-telemetry/lib/integrationsLogger';
import { CloudStore } from './cloud_store';
import { FlowHttpClient } from "./flow_http_client";
import { getPowerAutomateAddinVersion } from './excel_utils';
import { getSsoLoginUrl } from "./sso_login_url";

declare var Office: any;
declare var OfficeFirstPartyAuth: any;
const IntegrationNameForLogging = 'Excel';
const PowerAutomateDefaultEnvironment = '~default';
 
async function getExcelSource(GRAPH_ENDPOINT, graphHeaders, driveType, siteId) {
    if (driveType?.length > 0 && siteId?.length > 0) {
        if (driveType === "documentLibrary") {
            const resp = await fetch(`${GRAPH_ENDPOINT}/v1.0/sites/${siteId}`, {
                headers: graphHeaders
            });
            if (!resp.ok) {
                return null;
            }
 
            const respJson = await resp.json();
            if (!respJson?.id) {
                return null;
            }
            return `sites/${respJson?.id}`;
        } else if (driveType === "business") {
            return "me";
        }
    }
    return null;
}
 
function hideSpinner() {
    document.getElementById('spinner')!.style.display = 'block';
    document.getElementById('spinner-container')!.style.display = 'block';
    document.getElementById('flow-div')!.style.display = 'none';
}
 
async function telemetryInitialize(token: string): Promise<IntegrationsLogger> {
    try {
        // Parse the token
        const parsedToken = parseToken(token);
        if (!parsedToken) {
            throw new Error("Invalid token");
        }
 
        const audience = parsedToken.aud;
        const cloud = CloudStore.getCloudByAudience(audience);
        const cloudStore = new CloudStore(cloud);
        const version = getPowerAutomateAddinVersion();
 
        // Initialize logger configuration
        const logger = new IntegrationsLogger({
            appEnvironment: cloudStore.getSelectedCloud().key,
            integrationName: IntegrationNameForLogging,
            integrationVersion: version,
            appLocale: Office.context.displayLanguage || null,
            tenantId: parsedToken.tid,
            objectId: parsedToken.oid,
            puid: parsedToken.puid
        });
 
        // Create and use FlowHttpClient to fetch environments
        const flowHttpClient = new FlowHttpClient(logger, token)
        const defaultEnvironment = await flowHttpClient.getEnvironment(cloud, PowerAutomateDefaultEnvironment);
        logger.updateEnvironmentLocation(defaultEnvironment.location, defaultEnvironment.region, defaultEnvironment.id);
        return logger;
    } catch (error) {
        console.error('Error initializing telemetry:', error);
        throw new Error('Failed to initialize telemetry due to environment fetch failure');
    }
}
 
Office.onReady(async () => {
    hideSpinner();

    const ssoLoginUrl = getSsoLoginUrl(window.location.href);
    
    OfficeFirstPartyAuth.load(ssoLoginUrl, [FLOW_ENDPOINT]).then(async () => {
        let graphTokenResult: { accessToken: string };
        let flowTokenResult: { accessToken: string };
        try {
            // Important to fetch the tokens sequentially because getting two tokens simultaneously can cause auth errors.
            graphTokenResult = await getGraphAccessToken();
            flowTokenResult = await getPowerAutomateAccessToken();
        } catch (error) {
            console.error('Failed to acquire access tokens:', error);
            return;
        }

        telemetryInitialize(flowTokenResult.accessToken).then((logger) => {
            const scenarioInfo = logger.trackActivity('Excel.telemetryInitialize').info({ message: 'Logger initialized' });
            const scenarioLoad = logger.trackScenario('Office.OnReady.getTokens', 'Load');
            Office.context.document.getFilePropertiesAsync(fileResult => {
                // Step 1: Get the shared file id to call graph.
                if (fileResult?.value?.url?.startsWith('https')) {
                    // getGraphSharesApiPathFromUrl
                    // Encode the url to onedrive item-id
                    // https://docs.microsoft.com/en-us/onedrive/developer/rest-api/api/shares_get
                    const workbookUrlInBase64 = btoa(encodeURI(fileResult.value.url));
                    const encodedUrl =
                        'u!' + workbookUrlInBase64.replace('/(^=)/g', '').replace('/', '_').replace('+', '-');
                    const sharedApiPath = `/shares/${encodedUrl}/driveItem`;
                    // Step 2: Get the file id and drive id.
                    const graphToken = graphTokenResult.accessToken;
                    const graphAuthHeader = `Bearer ${graphToken}`;
                    const graphApplicationHeader = "WACPowerAutomateSDX, WANPowerAutomateSDX";
                    const graphScenarioHeader = "GetExcelFileMetadata";
                    const graphHeaders = {
                        'Authorization': graphAuthHeader,
                        'Accept': 'application/json',
                        'Application': graphApplicationHeader,
                        'Scenario': graphScenarioHeader
                    }

                    // Parameters for flow list and template
                    let autoFillParams = {};
                    let fileId = "nothing";
                    let hostDriveId = "nothing";

                    fetch(`${GRAPH_ENDPOINT}/v1.0${sharedApiPath}`, {
                        headers: graphHeaders
                    })
                    .then(response => response.json())
                    .then(async result => {
                        if (result?.id?.length > 0 &&
                            result?.parentReference?.driveId?.length > 0
                        ) {
                            const tag = "/root:/";
                            const path = result.parentReference?.path;
                            const pathIndex = path?.indexOf(tag);
                            const relativePath = pathIndex > 0 ? `${path.substr(pathIndex + tag.length - 1)}` : '';
                            fileId = result.id;
                            hostDriveId = result.parentReference.driveId;
                            const fileName = `${relativePath}/${result.name}`;
                            const driveType = result?.parentReference?.driveType;
                            const siteId = result?.parentReference?.siteId;

                            const excelSource = await getExcelSource(GRAPH_ENDPOINT, graphHeaders, driveType, siteId);
                            if (excelSource !== null) {
                                autoFillParams = {
                                    'parameters.officescripts.source': excelSource,
                                    'parameters.officescripts.drive': hostDriveId,
                                    'parameters.officescripts.fileId': fileId,
                                    'parameters.officescripts.fileName': fileName,
                                }
                            }
                        }

                        // Step 3: Load flow widget
                        const makeEndpoint = getMakeEndpointForToken(flowTokenResult.accessToken);
                        const invocationContext = getTaskPaneState("invocationContext");
                        scenarioLoad.completeWithSuccess();

                        // Use the scenarios here
                        let templateId: string | undefined = undefined;
                        if (getFlight("FlowGalleryEnabled") && invocationContext) {
                            try {
                                const params: InvocationProperties = JSON.parse(invocationContext);
                                templateId = sampleToTemplateId(params.context);
                                scenarioInfo.info({ message: `Loaded template widget` });
                            } catch (e) {
                                scenarioInfo.info({ message: `"Object does not contain a 'TemplateDefinition'."` });
                            }
                        }
                        loadFlowWidget({
                            endpoint: makeEndpoint,
                            exelHostDriveid: hostDriveId,
                            excelFileId: fileId,
                            autoFillParams,
                            flowToken: flowTokenResult.accessToken,
                            templateId
                        });
                        scenarioInfo.info({ message: `Loaded flow widget` });
                    })
                    .catch((error) => {
                        scenarioLoad.completeWithError({ message: 'Failed to load flow list and template.', error });
                    });
                }
            });
        })
        .catch((error) => {
            console.error('Failed to initialize telemetry:', error);
        });
    })
    .catch((error) => {
        console.error('Failed to load OfficeFirstPartyAuth:', error);
    });
});