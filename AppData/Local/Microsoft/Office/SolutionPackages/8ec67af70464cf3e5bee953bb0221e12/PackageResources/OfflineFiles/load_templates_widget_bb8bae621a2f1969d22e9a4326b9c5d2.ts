import { getWidgetTheme } from "../utils/get_widget_theme";
import { WidgetDoneCallback } from "../../types/widget_done_callback";
import { handleImplicitData } from "../utils/handle_implicit_data";
import { renderSampleFlowCreationPage, renderSuccessfulFlowCreationPage } from "./successful_flow_creation_page/successful_flow_creation_page";
import { hideFlowWidget, showFlowWidget } from "../utils/show_widget";
import { getPowerAutomateAccessToken, isTokenExpired } from "../utils/token_utils";

declare var MsFlowSdk: any;

export function loadTemplatesWidget(endpoint: string, flowToken: string, options: { templateDefinition?: string, templateId?: string, autoFillParams?: any }) {
    const sdk = new MsFlowSdk({
        hostName: endpoint,
        locale: Office.context.displayLanguage || 'en-us',
        hostId: 'ExcelSDX_OfficeCopilotExcel',
        hostLocale: Office.context.displayLanguage,
        hostVersion: Office.context.diagnostics.version,
        hostPlatform: Office.context.platform.toString(),
        enableWidgetV2: true,
    });
    const widgetRenderParams = {
        container: 'flow-div',
        enableOnBehalfOfTokens: true,
        templatesSettings: {
            defaultParams: options.autoFillParams,
        },
        widgetStyleSettings: {
            themeName: getWidgetTheme(),
        }
    };
    const widgetInstance = sdk.renderWidget('flowCreation', widgetRenderParams);

    widgetInstance.listen('GET_ACCESS_TOKEN', async (_requestParams: any, widgetDoneCallback: WidgetDoneCallback) => {
        // If the current token is expired, get a new one
        if (isTokenExpired(flowToken)) {
            const tokenResponse = await getPowerAutomateAccessToken();
            flowToken = tokenResponse.accessToken;
        }

        widgetDoneCallback(null, { token: flowToken });
    });

    widgetInstance.listen('WIDGET_READY', () => {
        showFlowWidget();
        if (options.templateId) {
            widgetInstance.notify("createFlowFromTemplate", {
                templateName: options.templateId
            });
        } else if (options.templateDefinition) {
            widgetInstance.notify("createFlowFromTemplateDefinition", {
                templateDefinition: options.templateDefinition
            });
        }
    });

    widgetInstance.listen('GET_IMPLICIT_DATA', (requestParam: { data: { implicitData?: object } }, widgetDoneCallback: WidgetDoneCallback) => {
        handleImplicitData(requestParam.data, widgetDoneCallback)
    });

    widgetInstance.listen('FLOW_CREATION_SUCCEEDED', () => {
        hideFlowWidget();
        if (options.templateId) {
            renderSampleFlowCreationPage();
        } else {
            renderSuccessfulFlowCreationPage(options.templateDefinition ?? "");
        }
    });
}
