// This build number should only be changed when login.html is updated.
// The new build number can be obtained from the SDX build pipeline in the step where artifacts are published to 1CDN.
// Only make the change once the login.html change has been deployed to Dogfood at least.
const BUILD_NUMBER_OLD_CDN = '1.0.2301.17006';
const BUILD_NUMBER_1CDN    = '1.0.2512.18027';

// The SSO (single sign on) login URL below is used to load the login.html page for SSO authentication.
// Every time we build and deploy a new version of the SDX, there is a new login.html artifact created and associated with a new build number.
// However, we can simply reuse the same login.html available from the URL with the older build number since pages on the CDN live indefinitely.
// The only time we would need to update the build number in the URL below is when there is a change to the login.html page itself.
const LOCALHOST_SSO_LOGIN_URL = 'https://localhost:3000/login.html';
const DOGFOOD_ENVIRONMENT_GUID = 'f7024bdc-7caf-4ca8-807d-2908f09640d6';
const PROD_ENVIRONMENT_GUID = '033f92d3-bc6d-439a-858a-a17acf70360a';

const OLD_CDN_OLD_DOMAIN_URL = `https://fa000000113.resources.office.net/${DOGFOOD_ENVIRONMENT_GUID}/${BUILD_NUMBER_OLD_CDN}/en-us_web/login.html`;
const build1CdnOldDomainUrl = (environmentGuid: string) =>
    `https://fa000000113.mro1cdnstorage.public.cdn.office.net/mro1cdnstorage/${environmentGuid}/sdx/fa000000113/${BUILD_NUMBER_1CDN}/en-us_web/login.html`;
const build1CdnNewDomainUrl = (environmentGuid: string) =>
    `https://fa000000113.mro1cdnstorage.public.onecdn.static.microsoft/mro1cdnstorage/${environmentGuid}/sdx/fa000000113/${BUILD_NUMBER_1CDN}/en-us_web/login.html`;

const ORIGIN_OLD_CDN_AND_OLD_DOMAIN = 'https://fa000000113.resources.office.net';
const ORIGIN_1CDN_AND_OLD_DOMAIN = 'https://fa000000113.mro1cdnstorage.public.cdn.office.net';
const ORIGIN_1CDN_AND_OCDI_DOMAIN = 'https://fa000000113.mro1cdnstorage.public.onecdn.static.microsoft';

function getEnvironmentGuid(href: string): string | null {
    if (href.includes(DOGFOOD_ENVIRONMENT_GUID)) {
        return DOGFOOD_ENVIRONMENT_GUID;
    }

    if (href.includes(PROD_ENVIRONMENT_GUID)) {
        return PROD_ENVIRONMENT_GUID;
    }

    return null;
}

export function getSsoLoginUrl(href: string): string {
    const origin = new URL(href).origin;
    const environmentGuid = getEnvironmentGuid(href) ?? PROD_ENVIRONMENT_GUID;

    if (origin.startsWith('https://localhost') || origin.startsWith('http://localhost')) {
        return LOCALHOST_SSO_LOGIN_URL;
    }

    if (origin === ORIGIN_OLD_CDN_AND_OLD_DOMAIN) {
        // Do not use environmentGuid, since that's what we've always been successfully doing while on the old CDN since 2022.
        return OLD_CDN_OLD_DOMAIN_URL;
    }

    if (origin === ORIGIN_1CDN_AND_OLD_DOMAIN) {
        return build1CdnOldDomainUrl(environmentGuid);
    }

    if (origin === ORIGIN_1CDN_AND_OCDI_DOMAIN) {
        return build1CdnNewDomainUrl(environmentGuid);
    }

    // NOTE: when we add sovereign cloud support, we must not default to a prod endpoint as below.
    console.warn(`Unrecognized origin: ${origin}. Defaulting to 1CDN login URL under old non-OCDI domain.`);
    return build1CdnOldDomainUrl(environmentGuid);
}