
interface VerificationEmailTemplateProps {
    name: string;
    verificationUrl: string;
}

interface PasswordResetEmailTemplateProps {
    name: string;
    resetUrl: string;
}

interface WelcomeEmailTemplateProps {
    name: string;
}

interface NotificationEmailTemplateProps {
    name: string;
    title: string;
    message: string;
}

interface AccountCreateEmailTemplateProps {
    name: string;
    email: string;
    role: string;
    title: string;
    message: string;
    password: string;
}

interface ClassCreateEmailTemplateProps {
    class_name: string;
    class_data: {
        schedule: {
            day: number;
            startTime: string;
            endTime: string;
        }[];
        continue: boolean;
    };
    email: string;
    title: string;
    message: string;
}

const escapeHtml = (value: string): string => {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character];
    });
};

const emailLayout = (
    title: string,
    content: string,
): string => {
    const projectName = escapeHtml(
        process.env.PROJECT_NAME || "Grama Niladhari Office Management System"
    );

    const frontendUrl = process.env.FRONTEND_URL || "#";

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(title)}</title>
</head>

<body style="
    margin: 0;
    padding: 0;
    background-color: #F8F6F3;
    font-family: Arial, Helvetica, sans-serif;
    color: #343434;
">
    <table
        width="100%"
        cellpadding="0"
        cellspacing="0"
        border="0"
        role="presentation"
        style="background-color: #F8F6F3; padding: 35px 12px;"
    >
        <tr>
            <td align="center">

                <table
                    width="100%"
                    cellpadding="0"
                    cellspacing="0"
                    border="0"
                    role="presentation"
                    style="
                        max-width: 620px;
                        background-color: #ffffff;
                        border-radius: 10px;
                        overflow: hidden;
                        border: 1px solid #EDE0CF;
                    "
                >

                    <tr>
                        <td style="
                            padding: 32px 35px;
                            background-color: #8D153A;
                            border-bottom: 5px solid #D6B56D;
                        ">
                            <p style="
                                margin: 0;
                                color: #EDE0CF;
                                font-size: 11px;
                                font-weight: bold;
                                letter-spacing: 2px;
                                text-transform: uppercase;
                            ">
                                SRI LANKA
                            </p>

                            <h1 style="
                                margin: 12px 0 0;
                                color: #ffffff;
                                font-size: 24px;
                                font-weight: 700;
                                line-height: 1.4;
                            ">
                                ${projectName}
                            </h1>

                            <p style="
                                margin: 9px 0 0;
                                color: #F8EDEF;
                                font-size: 13px;
                                line-height: 1.7;
                            ">
                                Digital Government Administration and Office Management
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td style="
                            padding: 38px 35px;
                            font-size: 15px;
                            line-height: 1.8;
                            color: #454545;
                        ">
                            ${content}
                        </td>
                    </tr>

                    <tr>
                        <td style="
                            padding: 25px 35px;
                            background-color: #F8F6F3;
                            border-top: 1px solid #EDE0CF;
                        ">
                            <p style="
                                margin: 0;
                                color: #8D153A;
                                font-size: 13px;
                                font-weight: bold;
                            ">
                                ${projectName}
                            </p>

                            <p style="
                                margin: 7px 0 0;
                                color: #71675D;
                                font-size: 12px;
                                line-height: 1.7;
                            ">
                                Digital administration and office management platform.
                            </p>

                            <p style="
                                margin: 15px 0 0;
                                color: #948A80;
                                font-size: 11px;
                                line-height: 1.6;
                            ">
                                This is an automated email. Please do not reply to this message.
                            </p>

                            <p style="
                                margin: 8px 0 0;
                                color: #948A80;
                                font-size: 11px;
                            ">
                                &copy; ${new Date().getFullYear()} ${projectName}. All rights reserved.
                            </p>
                        </td>
                    </tr>

                </table>

            </td>
        </tr>
    </table>
</body>
</html>
`;
};

const emailButton = (
    url: string,
    label: string,
): string => {
    return `
        <div style="text-align: center; margin: 30px 0;">
            <a
                href="${escapeHtml(url)}"
                target="_blank"
                style="
                    display: inline-block;
                    padding: 14px 30px;
                    background-color: #8D153A;
                    color: #ffffff;
                    text-decoration: none;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: bold;
                    border-bottom: 3px solid #D6B56D;
                "
            >
                ${escapeHtml(label)}
            </a>
        </div>
    `;
};

export const verificationEmailTemplate = ({
    name,
    verificationUrl,
}: VerificationEmailTemplateProps): string => {
    return emailLayout(
        "Verify Your Email Address",
        `
            <h2 style="
                margin: 0 0 18px;
                color: #8D153A;
                font-size: 23px;
            ">
                Verify your email address
            </h2>

            <p>Hello ${escapeHtml(name)},</p>

            <p>
                Welcome to the Grama Niladhari Office Management System.
                We are pleased to have you as part of our digital administration platform.
            </p>

            <p>
                Before accessing your account, please verify your email address
                to activate your account and access the system.
            </p>

            ${emailButton(verificationUrl, "Verify Email Address")}

            <div style="
                margin: 25px 0;
                padding: 16px 18px;
                background-color: #F8F6F3;
                border-left: 4px solid #D6B56D;
                border-radius: 5px;
            ">
                <p style="
                    margin: 0;
                    color: #8D153A;
                    font-size: 13px;
                    font-weight: bold;
                ">
                    Important Notice
                </p>

                <p style="
                    margin: 5px 0 0;
                    color: #5D554D;
                    font-size: 13px;
                ">
                    This verification link is valid for 15 minutes.
                    Please complete the verification before it expires.
                </p>
            </div>

            <p style="font-size: 13px; color: #71675D;">
                If the button does not work, copy and paste the verification
                link into your browser.
            </p>

            <p style="font-size: 13px; color: #71675D;">
                If you did not create this account, you can safely ignore this email.
            </p>
        `,
    );
};

export const passwordResetEmailTemplate = ({
    name,
    resetUrl,
}: PasswordResetEmailTemplateProps): string => {
    return emailLayout(
        "Password Reset Request",
        `
            <h2 style="
                margin: 0 0 18px;
                color: #8D153A;
                font-size: 23px;
            ">
                Reset your password
            </h2>

            <p>Hello ${escapeHtml(name)},</p>

            <p>
                We received a request to reset the password associated
                with your account.
            </p>

            <p>
                Use the button below to create a new password and regain
                access to the Grama Niladhari Office Management System.
            </p>

            ${emailButton(resetUrl, "Reset My Password")}

            <div style="
                margin: 25px 0;
                padding: 16px 18px;
                background-color: #F8F6F3;
                border-left: 4px solid #D6B56D;
                border-radius: 5px;
            ">
                <p style="
                    margin: 0;
                    color: #8D153A;
                    font-size: 13px;
                    font-weight: bold;
                ">
                    Security Notice
                </p>

                <p style="
                    margin: 5px 0 0;
                    color: #71675D;
                    font-size: 13px;
                ">
                    If you did not request a password reset, ignore this email.
                    Your existing password will remain unchanged.
                </p>
            </div>

            <p style="font-size: 13px; color: #71675D;">
                For your security, never share your password or reset link with anyone.
            </p>
        `,
    );
};

export const welcomeEmailTemplate = ({
    name,
}: WelcomeEmailTemplateProps): string => {
    return emailLayout(
        "Welcome to the Grama Niladhari Office Management System",
        `
            <h2 style="
                margin: 0 0 18px;
                color: #8D153A;
                font-size: 23px;
            ">
                Welcome aboard, ${escapeHtml(name)}!
            </h2>

            <p>
                Your account has been successfully created.
                We are pleased to welcome you to the Grama Niladhari Office Management System.
            </p>

            <p>
                You can now access the platform and use its available
                administrative services and features.
            </p>

            <div style="
                margin: 25px 0;
                padding: 20px;
                background-color: #F8F6F3;
                border: 1px solid #EDE0CF;
                border-radius: 8px;
            ">
                <h3 style="
                    margin: 0 0 15px;
                    color: #8D153A;
                    font-size: 16px;
                ">
                    Getting Started
                </h3>

                <p style="margin: 8px 0; font-size: 14px;">
                    <strong style="color: #8D153A;">01.</strong>
                    Sign in using your registered account credentials.
                </p>

                <p style="margin: 8px 0; font-size: 14px;">
                    <strong style="color: #8D153A;">02.</strong>
                    Access the administrative dashboard and available services.
                </p>

                <p style="margin: 8px 0; font-size: 14px;">
                    <strong style="color: #8D153A;">03.</strong>
                    Manage your assigned office responsibilities and activities.
                </p>
            </div>

            <p>
                Our platform is designed to support efficient office administration,
                improve information management, and streamline public services.
            </p>

            ${emailButton(process.env.FRONTEND_URL || "#", "Access the System")}

            <p style="font-size: 13px; color: #71675D;">
                We wish you success in your administrative responsibilities.
            </p>
        `,
    );
};

export const notificationEmailTemplate = ({
    name,
    title,
    message,
}: NotificationEmailTemplateProps): string => {
    return emailLayout(
        title,
        `
            <p style="
                margin: 0 0 8px;
                color: #8D153A;
                font-size: 11px;
                font-weight: bold;
                letter-spacing: 1.5px;
                text-transform: uppercase;
            ">
                SYSTEM NOTIFICATION
            </p>

            <h2 style="
                margin: 0 0 18px;
                color: #8D153A;
                font-size: 23px;
            ">
                ${escapeHtml(title)}
            </h2>

            <p>Hello ${escapeHtml(name)},</p>

            <div style="
                margin: 22px 0;
                padding: 20px;
                background-color: #F8F6F3;
                border: 1px solid #EDE0CF;
                border-left: 4px solid #8D153A;
                border-radius: 7px;
            ">
                <p style="
                    margin: 0;
                    color: #454545;
                    font-size: 14px;
                    line-height: 1.8;
                ">
                    ${escapeHtml(message)}
                </p>
            </div>

            <p>
                Please sign in to your account to review the latest updates
                and continue managing your office activities.
            </p>

            ${emailButton(process.env.FRONTEND_URL || "#", "View Notification")}

            <p style="font-size: 13px; color: #71675D;">
                Thank you for using the Grama Niladhari Office Management System.
            </p>
        `,
    );
};

export const accountCreateEmailTemplate = ({
    name,
    email,
    role,
    title,
    message,
    password,
}: AccountCreateEmailTemplateProps): string => {
    return emailLayout(
        title,
        `
            <h2 style="
                margin: 0 0 18px;
                color: #8D153A;
                font-size: 23px;
            ">
                ${escapeHtml(title)}
            </h2>

            <p>Hello ${escapeHtml(name)},</p>

            <p>
                ${escapeHtml(message)}
            </p>

            <p>
                Your account has been created successfully.
                You can use the account details below to access the system.
            </p>

            <div style="
                margin: 25px 0;
                padding: 22px;
                background-color: #F8F6F3;
                border: 1px solid #EDE0CF;
                border-radius: 8px;
            ">
                <h3 style="
                    margin: 0 0 18px;
                    color: #8D153A;
                    font-size: 16px;
                ">
                    Account Information
                </h3>

                <p style="margin: 10px 0; font-size: 14px;">
                    <strong>Email Address</strong><br />
                    ${escapeHtml(email)}
                </p>

                <p style="margin: 10px 0; font-size: 14px;">
                    <strong>Account Role</strong><br />
                    ${escapeHtml(role)}
                </p>

                <p style="margin: 10px 0; font-size: 14px;">
                    <strong>Temporary Password</strong><br />
                    <span style="
                        display: inline-block;
                        margin-top: 5px;
                        padding: 8px 12px;
                        background-color: #EDE0CF;
                        border-radius: 5px;
                        color: #8D153A;
                        font-family: monospace;
                        word-break: break-all;
                    ">
                        ${escapeHtml(password)}
                    </span>
                </p>
            </div>

            <div style="
                margin: 20px 0;
                padding: 15px;
                background-color: #F8F6F3;
                border-left: 4px solid #D6B56D;
                border-radius: 5px;
            ">
                <p style="
                    margin: 0;
                    color: #8D153A;
                    font-size: 13px;
                    font-weight: bold;
                ">
                    Security Recommendation
                </p>

                <p style="
                    margin: 5px 0 0;
                    color: #71675D;
                    font-size: 13px;
                ">
                    Sign in using your account credentials and change
                    your temporary password as soon as possible.
                </p>
            </div>

            ${emailButton(process.env.FRONTEND_URL || "#", "Access Your Account")}
        `,
    );
};

export const classesCreateEmailTemplate = ({
    class_name,
    class_data,
    email,
    title,
    message,
}: ClassCreateEmailTemplateProps): string => {
    const schedule = class_data.schedule || [];

    const days = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
    ];

    const scheduleHtml = schedule.map((item) => {
        const day = days[item.day] || "Unspecified";

        return `
            <tr>
                <td style="
                    padding: 12px;
                    border-bottom: 1px solid #EDE0CF;
                    color: #454545;
                    font-size: 13px;
                    font-weight: bold;
                ">
                    ${day}
                </td>

                <td style="
                    padding: 12px;
                    border-bottom: 1px solid #EDE0CF;
                    color: #5D554D;
                    font-size: 13px;
                ">
                    ${escapeHtml(item.startTime)} - ${escapeHtml(item.endTime)}
                </td>
            </tr>
        `;
    }).join("");

    return emailLayout(
        title,
        `
            <p style="
                margin: 0 0 8px;
                color: #8D153A;
                font-size: 11px;
                font-weight: bold;
                letter-spacing: 1.5px;
                text-transform: uppercase;
            ">
                SYSTEM UPDATE
            </p>

            <h2 style="
                margin: 0 0 18px;
                color: #8D153A;
                font-size: 23px;
            ">
                ${escapeHtml(title)}
            </h2>

            <p>Hello,</p>

            <p>
                ${escapeHtml(message)}
            </p>

            <div style="
                margin: 25px 0;
                padding: 20px;
                background-color: #F8F6F3;
                border: 1px solid #EDE0CF;
                border-radius: 8px;
            ">
                <p style="
                    margin: 0 0 6px;
                    color: #71675D;
                    font-size: 12px;
                    font-weight: bold;
                    text-transform: uppercase;
                ">
                    Information
                </p>

                <h3 style="
                    margin: 0 0 20px;
                    color: #8D153A;
                    font-size: 19px;
                ">
                    ${escapeHtml(class_name)}
                </h3>

                <p style="
                    margin: 0 0 12px;
                    color: #454545;
                    font-size: 14px;
                    font-weight: bold;
                ">
                    Schedule
                </p>

                <table
                    width="100%"
                    cellpadding="0"
                    cellspacing="0"
                    border="0"
                    role="presentation"
                    style="
                        border: 1px solid #EDE0CF;
                        background-color: #ffffff;
                        border-radius: 6px;
                    "
                >
                    <tr>
                        <td style="
                            padding: 11px 12px;
                            background-color: #EDE0CF;
                            color: #8D153A;
                            font-size: 12px;
                            font-weight: bold;
                        ">
                            DAY
                        </td>

                        <td style="
                            padding: 11px 12px;
                            background-color: #EDE0CF;
                            color: #8D153A;
                            font-size: 12px;
                            font-weight: bold;
                        ">
                            TIME
                        </td>
                    </tr>

                    ${scheduleHtml || `
                        <tr>
                            <td colspan="2" style="
                                padding: 15px;
                                color: #71675D;
                                font-size: 13px;
                            ">
                                No schedule information available.
                            </td>
                        </tr>
                    `}
                </table>

                <div style="
                    margin-top: 18px;
                    padding: 13px;
                    background-color: #EDE0CF;
                    border-radius: 6px;
                ">
                    <p style="
                        margin: 0;
                        color: #8D153A;
                        font-size: 13px;
                    ">
                        <strong>Frequency:</strong>
                        ${class_data.continue ? "Weekly recurring" : "One-time"}
                    </p>
                </div>
            </div>

            <p style="font-size: 13px; color: #71675D;">
                Please sign in to your account to review your latest updates
                and relevant information.
            </p>

            ${emailButton(process.env.FRONTEND_URL || "#", "Open System")}
        `,
    );
};
