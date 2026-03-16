import React from 'react';
import ReactDOM from 'react-dom';
import { PrimaryButton, IButtonStyles } from "@fluentui/react/lib/Button";
import aiImage from "./assets/ai_image.png";
import allSetImage from "./assets/all_set.png";
import styles from "./successfulFlowCreationPageStyles.module.css";
import { Recurrence } from './recurrence';
import { getExcelTheme } from '../../../utils/get_excel_theme';
import { launchCopilotSDX, launchPowerAutomateSDX } from '../../../utils/office_js_shim';

type Props = {
    successMessage: string
    isCopilot: boolean
};

const returnToCopilotButtonId = "ReturnToCopilotButton";

export function renderSuccessfulFlowCreationPage(templateDefinition: string) {
    const parsedDefinition = tryParseTemplateDefinition(templateDefinition);
    const recurrence: Recurrence = parsedDefinition.properties?.definition?.triggers?.Recurrence?.recurrence;
    const { weekDays, hours, minutes } = recurrence?.schedule || {};
    let successMessage: string;
    if (!weekDays || !hours || !minutes) {
        successMessage = "The flow has been successfully generated";
    } else {
        const days = weekDays.join(", ");
        const formattedMinutes = minutes.map((minute => minute < 10 ? `0${minute}` : minute))
        const startTimes = hours.flatMap((hour) => formattedMinutes.flatMap((minute => `${hour}:${minute}`)));
        successMessage = `The flow has been successfully generated. Copilot will execute this flow every ${days} at ${startTimes}.`;
    }

    ReactDOM.render(<SuccessfulFlowCreationPage successMessage={successMessage} isCopilot={true}/>, document.getElementById('root-div'));
}

export function renderSampleFlowCreationPage() {
    ReactDOM.render(<SuccessfulFlowCreationPage successMessage={"The sample flow has been successfully generated"} isCopilot={false} />, document.getElementById('root-div'));
}

function tryParseTemplateDefinition(templateDefinition: string) {
    try {
        return JSON.parse(templateDefinition);
    } catch (e) {
        // If an invalid JSON is sent, use a generic message instead of failing.
        return {};
    }
}

function getImage(isCopilot: boolean) {
    if (isCopilot) {
        return <img src={aiImage} alt="AI" />;
    }
    return <img src={allSetImage} alt="All set" className={styles.successImage} />;
}

function SuccessfulFlowCreationPage({
    successMessage,
    isCopilot
}: Props) {
    return (
        <div className={styles.successfulFlowCreationPage}>
            <div className={styles.textSummary}>
                {successMessage}
            </div>
            <div className={styles.aiImage}>
                {getImage(isCopilot)}
            </div>
            <div>
                <PrimaryButton
                    text={isCopilot ? "Return to Copilot" : "Return to Power Automate"}
                    ariaLabel={isCopilot ? "Return to Copilot" : "Return to Power Automate"}
                    styles={getPrimaryButtonStyles()}
                    onClick={() => {
                        if (isCopilot) {
                            launchCopilotSDX();
                        } else {
                            launchPowerAutomateSDX();
                        }
                    }}
                    primary={true}
                    id={returnToCopilotButtonId}
                    theme={getExcelTheme()}
                />
            </div>
        </div>
    );
}

function getPrimaryButtonStyles(): IButtonStyles {
    return {
        root: {
            borderRadius: "2px",
            fontSize: "12px",
            fontWeight: 600,
            height: "26px",
        }
    }
}
