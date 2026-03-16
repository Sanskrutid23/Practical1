import { getStringFlight } from "./flights";

type SampleId = "flow-samples-1" | "flow-samples-2" | "flow-samples-3" | "flow-samples-4" | "flow-samples-5" | "flow-samples-6";
export function sampleToTemplateId(sample: SampleId): string {
    const value = getStringFlight("MakeEndpoint");
    if (value && ["test", "preprod"].includes(value)) {
        switch (sample) {
            case "flow-samples-1": // Send Bulk Emails
                return "7eeefdb9328b486fbe7204783161e2af";
            case "flow-samples-2": // Convert CSV to Excel
                return "ccc20ea47eb34039bbb745ed41218967";
            case "flow-samples-3": // Schedule a Report
                return "ad367905e3f240aea6e6bb51605e3a6f";
            case "flow-samples-4": // Track Planner Task
                return "7d3cf4addcb845ae95dfcf0f223e98c6";
            case "flow-samples-5": // Monitor incoming emails
                return "d22eb979395a47aea50176202db707e3";
            case "flow-samples-6": // Import from Sharepoint
                return "7b9a2c58b7ef4617821c25e24ab2965c";
            default:
                throw new Error(`Unknown sample: ${sample}`);
        }

    }
    switch (sample) {
        case "flow-samples-1": // Send Bulk Emails
            return "1f6ba30c551d4a589ced66846985f1d9";
        case "flow-samples-2": // Convert CSV to Excel
            return "5276531b30314a6ab95b2feb63b24dfc";
        case "flow-samples-3": // Schedule a Report
            return "40a65fb97a8e4e4aae63501fe8df52c6";
        case "flow-samples-4": // Track Planner Task
            return "1a627167ed114c12beb4b33ae627bab8";
        case "flow-samples-5": // Monitor incoming emails
            return "1bd18b04e16842ff956ac18d9fcc98fb";
        case "flow-samples-6": // Import from Sharepoint
            return "7b9a2c58b7ef4617821c25e24ab2965c";
        default:
            throw new Error(`Unknown sample: ${sample}`);
    }
}
