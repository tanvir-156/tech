import secrets

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.html import escape


# =========================================================
# GENERATE OTP
# =========================================================

def generate_email_otp():

    return str(
        100000 + secrets.randbelow(900000)
    )


# =========================================================
# COMMON HTML EMAIL TEMPLATE
# =========================================================

def otp_email_template(
    user,
    otp,
    title,
    description,
    code_label,
    security_message,
    symbol
):

    name = escape(user.first_name or "Customer")

    formatted_otp = " ".join(str(otp))

    return f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">
        <title>{title}</title>
    </head>

    <body style="
        margin:0;
        padding:0;
        background-color:#f4f5f7;
        font-family:Arial, Helvetica, sans-serif;
    ">

        <table width="100%"
               cellpadding="0"
               cellspacing="0"
               role="presentation"
               style="background-color:#f4f5f7;">

            <tr>
                <td align="center" style="padding:30px 12px;">

                    <table width="100%"
                           cellpadding="0"
                           cellspacing="0"
                           role="presentation"
                           style="
                               max-width:540px;
                               background-color:#ffffff;
                               border-radius:16px;
                               overflow:hidden;
                           ">

                        <!-- HEADER -->

                        <tr>
                            <td align="center" style="
                                background-color:#FF6B00;
                                padding:30px 20px;
                            ">

                                <h1 style="
                                    margin:0;
                                    font-size:34px;
                                    color:#ffffff;
                                    font-weight:bold;
                                ">
                                    TechNest
                                </h1>

                                <p style="
                                    margin:8px 0 0;
                                    color:#ffffff;
                                    font-size:11px;
                                    letter-spacing:2px;
                                ">
                                    YOUR TECHNOLOGY DESTINATION
                                </p>

                            </td>
                        </tr>


                        <!-- EMAIL BODY -->

                        <tr>
                            <td style="padding:32px 24px;">

                                <!-- ICON -->

                                <div style="
                                    text-align:center;
                                    margin-bottom:20px;
                                ">

                                    <span style="
                                        display:inline-block;
                                        background-color:#fff1e6;
                                        color:#FF6B00;
                                        width:65px;
                                        height:65px;
                                        line-height:65px;
                                        border-radius:50%;
                                        font-size:30px;
                                    ">
                                        {symbol}
                                    </span>

                                </div>


                                <!-- TITLE -->

                                <h2 style="
                                    color:#172033;
                                    font-size:24px;
                                    text-align:center;
                                    margin:0 0 26px;
                                ">
                                    {title}
                                </h2>


                                <!-- GREETING -->

                                <p style="
                                    color:#374151;
                                    font-size:15px;
                                    line-height:1.7;
                                ">
                                    Hello <strong>{name}</strong>,
                                </p>

                                <p style="
                                    color:#64748b;
                                    font-size:15px;
                                    line-height:1.7;
                                ">
                                    {description}
                                </p>


                                <!-- OTP BOX -->

                                <div style="
                                    background-color:#fff7ed;
                                    border:1px dashed #fdba74;
                                    border-radius:12px;
                                    padding:24px 10px;
                                    text-align:center;
                                    margin:28px 0;
                                ">

                                    <p style="
                                        margin:0;
                                        color:#9a3412;
                                        font-size:12px;
                                        font-weight:bold;
                                        letter-spacing:1px;
                                    ">
                                        {code_label}
                                    </p>

                                    <p style="
                                        margin:18px 0;
                                        font-size:32px;
                                        font-weight:bold;
                                        color:#FF6B00;
                                        letter-spacing:3px;
                                    ">
                                        {formatted_otp}
                                    </p>

                                    <p style="
                                        margin:0;
                                        color:#9a3412;
                                        font-size:13px;
                                    ">
                                        &#9201; Valid for 10 minutes
                                    </p>

                                </div>


                                <!-- SECURITY MESSAGE -->

                                <div style="
                                    background-color:#f8fafc;
                                    border-left:3px solid #FF6B00;
                                    border-radius:6px;
                                    padding:15px;
                                    margin-bottom:26px;
                                ">

                                    <p style="
                                        margin:0 0 6px;
                                        font-size:13px;
                                        font-weight:bold;
                                        color:#334155;
                                    ">
                                        Security Notice
                                    </p>

                                    <p style="
                                        margin:0;
                                        font-size:13px;
                                        color:#64748b;
                                        line-height:1.7;
                                    ">
                                        {security_message}
                                    </p>

                                </div>


                                <!-- SIGNATURE -->

                                <p style="
                                    color:#475569;
                                    font-size:14px;
                                    line-height:1.8;
                                    margin-bottom:0;
                                ">
                                    Best regards,<br>

                                    <strong style="color:#172033;">
                                        The TechNest Team
                                    </strong>
                                </p>

                            </td>
                        </tr>


                        <!-- FOOTER -->

                        <tr>
                            <td align="center" style="
                                background-color:#172033;
                                padding:25px 20px;
                            ">

                                <p style="
                                    margin:0;
                                    color:#ffffff;
                                    font-size:19px;
                                    font-weight:bold;
                                ">
                                    TechNest
                                </p>

                                <p style="
                                    margin:8px 0;
                                    color:#cbd5e1;
                                    font-size:12px;
                                ">
                                    Smart Technology.
                                    Better Experience.
                                </p>

                                <p style="
                                    margin:16px 0 0;
                                    color:#94a3b8;
                                    font-size:11px;
                                ">
                                    This is an automatically generated email.
                                </p>

                            </td>
                        </tr>

                    </table>

                </td>
            </tr>

        </table>

    </body>
    </html>
    """


# =========================================================
# EMAIL VERIFICATION OTP
# =========================================================

def send_verification_otp(user):

    otp = generate_email_otp()

    user.email_otp = otp

    user.email_otp_created_at = timezone.now()

    user.save(
        update_fields=[
            'email_otp',
            'email_otp_created_at',
        ]
    )

    html_message = otp_email_template(

        user=user,

        otp=otp,

        title="Verify your email address",

        description=(
            "Welcome to TechNest! Use the verification "
            "code below to complete your registration "
            "and secure your account."
        ),

        code_label="YOUR VERIFICATION CODE",

        security_message=(
            "For your security, never share this code "
            "with anyone. If you did not create an "
            "account, please ignore this email."
        ),

        symbol="&#9993;"
    )

    send_mail(

        subject='TechNest | Verify Your Email',

        message=(
            f'Hello {user.first_name or "Customer"},\n\n'
            f'Your email verification OTP is: {otp}\n\n'
            'This OTP is valid for 10 minutes.\n\n'
            'Never share this code with anyone.\n\n'
            'If you did not create this account, '
            'please ignore this email.\n\n'
            'Best regards,\n'
            'The TechNest Team'
        ),

        from_email=settings.DEFAULT_FROM_EMAIL,

        recipient_list=[
            user.email
        ],

        html_message=html_message,

        fail_silently=False
    )


# =========================================================
# PASSWORD RESET OTP
# =========================================================

def send_password_reset_otp(user):

    otp = generate_email_otp()

    user.password_reset_otp = otp

    user.password_reset_otp_created_at = timezone.now()

    user.save(
        update_fields=[
            'password_reset_otp',
            'password_reset_otp_created_at',
        ]
    )

    html_message = otp_email_template(

        user=user,

        otp=otp,

        title="Reset your password",

        description=(
            "We received a request to reset your "
            "TechNest account password. Use the "
            "code below to continue."
        ),

        code_label="YOUR PASSWORD RESET CODE",

        security_message=(
            "Never share this code with anyone. "
            "If you did not request a password reset, "
            "you can safely ignore this email."
        ),

        symbol="&#128274;"
    )

    send_mail(

        subject='TechNest | Reset Your Password',

        message=(
            f'Hello {user.first_name or "Customer"},\n\n'
            f'Your password reset OTP is: {otp}\n\n'
            'This OTP is valid for 10 minutes.\n\n'
            'Never share this code with anyone.\n\n'
            'If you did not request a password reset, '
            'please ignore this email.\n\n'
            'Best regards,\n'
            'The TechNest Team'
        ),

        from_email=settings.DEFAULT_FROM_EMAIL,

        recipient_list=[
            user.email
        ],

        html_message=html_message,

        fail_silently=False
    )