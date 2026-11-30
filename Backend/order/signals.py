import logging

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.utils.html import escape

from .models import Order


logger = logging.getLogger(__name__)


# =========================================================
# ORDER STATUS CONFIGURATION
# =========================================================

STATUS_CONFIG = {

    "pending": {
        "color": "#d97706",
        "background": "#fff7ed",
        "icon": "&#9203;",
        "title": "Your order has been received!",
        "description": (
            "We have received your order and "
            "it is awaiting confirmation."
        ),
    },

    "confirmed": {
        "color": "#2563eb",
        "background": "#eff6ff",
        "icon": "&#10003;",
        "title": "Your order is confirmed!",
        "description": (
            "Your order has been confirmed and "
            "is being prepared for shipment."
        ),
    },

    "shipped": {
        "color": "#ea580c",
        "background": "#fff7ed",
        "icon": "&#128666;",
        "title": "Your order is on its way!",
        "description": (
            "Great news! Your order has been shipped "
            "and is on its way to your delivery address."
        ),
    },

    "delivered": {
        "color": "#16a34a",
        "background": "#f0fdf4",
        "icon": "&#10003;",
        "title": "Your order has been delivered!",
        "description": (
            "Your order has been successfully delivered. "
            "Thank you for shopping with TechNest!"
        ),
    },

    "cancelled": {
        "color": "#dc2626",
        "background": "#fef2f2",
        "icon": "&#10005;",
        "title": "Your order has been cancelled",
        "description": (
            "Your order has been cancelled. "
            "Please check your account for further details."
        ),
    },
}


# =========================================================
# CURRENCY FORMAT
# =========================================================

def format_money(amount):

    return f"&#2547;{amount:,.2f}"


# =========================================================
# COMMON HTML EMAIL TEMPLATE
# =========================================================

def email_template(title, content):

    return f"""
    <!DOCTYPE html>
    <html lang="en">

    <head>

        <meta charset="UTF-8">

        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">

        <title>{escape(title)}</title>

    </head>

    <body style="
        margin:0;
        padding:0;
        background-color:#f1f5f9;
        font-family:Arial, Helvetica, sans-serif;
    ">

        <table width="100%"
               cellpadding="0"
               cellspacing="0"
               role="presentation"
               style="background-color:#f1f5f9;">

            <tr>

                <td align="center"
                    style="padding:30px 12px;">

                    <table width="100%"
                           cellpadding="0"
                           cellspacing="0"
                           role="presentation"
                           style="
                               max-width:580px;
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
                                    color:#ffffff;
                                    font-size:34px;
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


                        <!-- CONTENT -->

                        <tr>

                            <td style="padding:30px 24px;">

                                {content}

                                <p style="
                                    margin:28px 0 0;
                                    color:#475569;
                                    font-size:14px;
                                    line-height:1.8;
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
                                padding:26px 20px;
                            ">

                                <p style="
                                    margin:0;
                                    font-size:20px;
                                    font-weight:bold;
                                    color:#ffffff;
                                ">
                                    TechNest
                                </p>

                                <p style="
                                    margin:10px 0;
                                    color:#cbd5e1;
                                    font-size:12px;
                                ">
                                    Smart Technology.
                                    Better Experience.
                                </p>

                                <p style="
                                    margin:16px 0 0;
                                    font-size:11px;
                                    color:#94a3b8;
                                ">
                                    This is an automatically
                                    generated email.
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
# EMAIL HELPER
# =========================================================

def send_order_email(
    recipient,
    subject,
    message,
    order_id,
    html_message=None
):

    try:

        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            html_message=html_message,
            fail_silently=False,
        )

    except Exception:

        logger.exception(
            "Failed to send email for order #%s",
            order_id
        )


# =========================================================
# GENERATE ORDER ITEMS HTML
# =========================================================

def generate_order_items_html(order):

    rows = []

    for item in order.items.all():

        variants = [
            str(value)
            for value in [
                item.ram,
                item.storage,
                item.color_name,
            ]
            if value
        ]

        variant_text = escape(
            " | ".join(variants)
        )

        rows.append(f"""

            <tr>

                <td style="
                    padding:16px 8px 16px 0;
                    border-bottom:1px solid #e2e8f0;
                    vertical-align:top;
                ">

                    <p style="
                        margin:0;
                        font-size:14px;
                        font-weight:bold;
                        color:#172033;
                        line-height:1.5;
                    ">
                        {escape(item.product_name)}
                    </p>

                    <p style="
                        margin:5px 0 0;
                        font-size:12px;
                        color:#64748b;
                        line-height:1.5;
                    ">
                        {variant_text}
                    </p>

                    <p style="
                        margin:5px 0 0;
                        font-size:12px;
                        color:#64748b;
                    ">
                        Quantity: {item.quantity}
                    </p>

                </td>

                <td align="right" style="
                    padding:16px 0;
                    border-bottom:1px solid #e2e8f0;
                    vertical-align:middle;
                    font-size:14px;
                    font-weight:bold;
                    color:#172033;
                    white-space:nowrap;
                ">

                    {format_money(item.line_total)}

                </td>

            </tr>

        """)

    return "".join(rows)


# =========================================================
# ORDER TRACKING PROGRESS
# =========================================================

def generate_tracking_html(status):

    steps = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
    ]

    status_keys = [
        key for key, label in steps
    ]

    if status not in status_keys:
        return ""

    current_index = status_keys.index(status)

    columns = []

    for index, (key, label) in enumerate(steps):

        if index < current_index:

            background = "#16a34a"
            text_color = "#ffffff"
            label_color = "#16a34a"
            symbol = "&#10003;"

        elif index == current_index:

            background = "#FF6B00"
            text_color = "#ffffff"
            label_color = "#ea580c"
            symbol = str(index + 1)

        else:

            background = "#e2e8f0"
            text_color = "#64748b"
            label_color = "#94a3b8"
            symbol = str(index + 1)

        columns.append(f"""

            <td width="25%"
                align="center"
                valign="top"
                style="padding:8px 2px;">

                <span style="
                    display:inline-block;
                    width:34px;
                    height:34px;
                    line-height:34px;
                    background-color:{background};
                    color:{text_color};
                    border-radius:50%;
                    font-size:14px;
                    font-weight:bold;
                ">

                    {symbol}

                </span>

                <p style="
                    margin:10px 0 0;
                    font-size:11px;
                    font-weight:bold;
                    color:{label_color};
                ">

                    {label}

                </p>

            </td>

        """)

    return f"""

        <h3 style="
            margin:26px 0 12px;
            font-size:15px;
            color:#172033;
        ">
            Track your order
        </h3>

        <table width="100%"
               cellpadding="0"
               cellspacing="0"
               role="presentation"
               style="
                   background-color:#f8fafc;
                   border-radius:10px;
               ">

            <tr>

                {"".join(columns)}

            </tr>

        </table>

    """


# =========================================================
# ORDER CONFIRMATION HTML
# =========================================================

def generate_confirmation_html(order):

    name = escape(
        order.shipping_name or "Customer"
    )

    address = escape(
        order.shipping_address or ""
    ).replace("\n", "<br>")

    products_html = generate_order_items_html(order)

    config = STATUS_CONFIG.get(
        order.status,
        STATUS_CONFIG["pending"]
    )

    status_color = config["color"]

    status_background = config["background"]

    order_status = escape(
        order.get_status_display()
    )

    # Use the existing delivery charge when available.
    # Otherwise calculate the difference from order totals.

    delivery_charge = getattr(
        order,
        "delivery_charge",
        None
    )

    if delivery_charge is None:

        delivery_charge = (
            order.total_amount
            - order.subtotal
            + order.discount_amount
        )

    # Payment information

    if order.payment_method == "cod":

        payment_method = "Cash on Delivery"

        payment_note = (
            "Payment will be collected on delivery."
        )

    else:

        payment_method = "SSLCommerz"

        payment_note = (
            "Please check your order page for "
            "the latest payment status."
        )

    content = f"""

        <!-- SUCCESS ICON -->

        <div style="
            text-align:center;
            margin-bottom:20px;
        ">

            <span style="
                display:inline-block;
                width:65px;
                height:65px;
                line-height:65px;
                border-radius:50%;
                background-color:#e8f8ee;
                color:#16a34a;
                font-size:32px;
                font-weight:bold;
            ">

                &#10003;

            </span>

        </div>


        <!-- TITLE -->

        <h2 style="
            margin:0;
            color:#172033;
            font-size:25px;
            text-align:center;
        ">

            Thank you for your order!

        </h2>

        <p style="
            margin:12px 0 26px;
            color:#64748b;
            font-size:14px;
            text-align:center;
        ">

            Your order has been received successfully.

        </p>


        <!-- GREETING -->

        <p style="
            color:#334155;
            font-size:15px;
            line-height:1.7;
        ">

            Hello <strong>{name}</strong>,

        </p>

        <p style="
            color:#64748b;
            font-size:14px;
            line-height:1.8;
        ">

            Thank you for shopping with TechNest.
            We will keep you updated as your
            order progresses.

        </p>


        <!-- ORDER INFORMATION -->

        <table width="100%"
               cellpadding="0"
               cellspacing="0"
               role="presentation"
               style="
                   background-color:#fff7ed;
                   border:1px solid #fed7aa;
                   border-radius:10px;
                   margin:24px 0;
               ">

            <tr>

                <td style="padding:18px 12px;">

                    <p style="
                        margin:0;
                        font-size:10px;
                        font-weight:bold;
                        color:#9a3412;
                    ">
                        ORDER NUMBER
                    </p>

                    <p style="
                        margin:8px 0 0;
                        font-size:22px;
                        font-weight:bold;
                        color:#172033;
                    ">
                        #{order.pk}
                    </p>

                </td>

                <td align="right"
                    style="padding:18px 12px;">

                    <p style="
                        margin:0 0 8px;
                        font-size:10px;
                        font-weight:bold;
                        color:#9a3412;
                    ">
                        ORDER STATUS
                    </p>

                    <span style="
                        display:inline-block;
                        padding:7px 12px;
                        background-color:{status_background};
                        color:{status_color};
                        border:1px solid {status_color};
                        border-radius:20px;
                        font-size:12px;
                        font-weight:bold;
                    ">

                        {order_status}

                    </span>

                </td>

            </tr>

        </table>


        <!-- ORDER ITEMS -->

        <h3 style="
            margin:26px 0 8px;
            font-size:17px;
            color:#172033;
        ">
            Order items
        </h3>

        <table width="100%"
               cellpadding="0"
               cellspacing="0"
               role="presentation">

            {products_html}

        </table>


        <!-- PRICE SUMMARY -->

        <table width="100%"
               cellpadding="0"
               cellspacing="0"
               role="presentation"
               style="
                   margin:24px 0;
                   background-color:#f8fafc;
                   border-radius:10px;
               ">

            <tr>

                <td style="
                    padding:18px 16px 10px;
                    font-size:14px;
                    color:#64748b;
                ">
                    Subtotal
                </td>

                <td align="right" style="
                    padding:18px 16px 10px;
                    font-size:14px;
                    color:#172033;
                ">
                    {format_money(order.subtotal)}
                </td>

            </tr>

            <tr>

                <td style="
                    padding:10px 16px;
                    font-size:14px;
                    color:#64748b;
                ">
                    Discount
                </td>

                <td align="right" style="
                    padding:10px 16px;
                    font-size:14px;
                    color:#16a34a;
                ">
                    -{format_money(order.discount_amount)}
                </td>

            </tr>

            <tr>

                <td style="
                    padding:10px 16px 18px;
                    font-size:14px;
                    color:#64748b;
                ">
                    Delivery charge
                </td>

                <td align="right" style="
                    padding:10px 16px 18px;
                    font-size:14px;
                    color:#172033;
                ">
                    {format_money(delivery_charge)}
                </td>

            </tr>

            <tr>

                <td style="
                    padding:18px 16px;
                    border-top:1px solid #e2e8f0;
                    font-size:16px;
                    font-weight:bold;
                    color:#172033;
                ">
                    Total amount
                </td>

                <td align="right" style="
                    padding:18px 16px;
                    border-top:1px solid #e2e8f0;
                    font-size:22px;
                    font-weight:bold;
                    color:#FF6B00;
                ">
                    {format_money(order.total_amount)}
                </td>

            </tr>

        </table>


        <!-- PAYMENT INFORMATION -->

        <div style="
            padding:18px;
            border:1px solid #e2e8f0;
            border-radius:10px;
            margin-bottom:16px;
        ">

            <h3 style="
                margin:0 0 12px;
                font-size:15px;
                color:#172033;
            ">

                <span style="color:#FF6B00;">
                    &#128179;
                </span>

                Payment information

            </h3>

            <p style="
                margin:0 0 8px;
                font-size:14px;
                font-weight:bold;
                color:#334155;
            ">
                {payment_method}
            </p>

            <p style="
                margin:0;
                font-size:13px;
                color:#64748b;
                line-height:1.7;
            ">
                {payment_note}
            </p>

        </div>


        <!-- SHIPPING ADDRESS -->

        <div style="
            padding:18px;
            border:1px solid #e2e8f0;
            border-radius:10px;
            margin-bottom:24px;
        ">

            <h3 style="
                margin:0 0 12px;
                font-size:15px;
                color:#172033;
            ">

                <span style="color:#FF6B00;">
                    &#128205;
                </span>

                Shipping address

            </h3>

            <p style="
                margin:0;
                font-size:14px;
                line-height:1.8;
                color:#64748b;
            ">
                {address}
            </p>

        </div>


        <!-- INFORMATION -->

        <div style="
            background-color:#f8fafc;
            border-left:3px solid #FF6B00;
            border-radius:6px;
            padding:16px;
        ">

            <p style="
                margin:0;
                font-size:13px;
                line-height:1.7;
                color:#64748b;
            ">

                You can view your order details and
                track its progress from your
                TechNest account.

            </p>

        </div>

    """

    return email_template(
        "Order Confirmation",
        content
    )


# =========================================================
# ORDER STATUS UPDATE HTML
# =========================================================

def generate_status_update_html(
    order_id,
    shipping_name,
    status,
    status_display
):

    config = STATUS_CONFIG.get(
        status,
        {
            "color": "#FF6B00",
            "background": "#fff7ed",
            "icon": "&#128230;",
            "title": "Your order status has been updated",
            "description": (
                "Please check your account for "
                "the latest order information."
            ),
        }
    )

    name = escape(
        shipping_name or "Customer"
    )

    color = config["color"]

    background = config["background"]

    icon = config["icon"]

    title = config["title"]

    description = config["description"]

    tracking_html = generate_tracking_html(
        status
    )

    content = f"""

        <!-- STATUS ICON -->

        <div style="
            text-align:center;
            margin-bottom:20px;
        ">

            <span style="
                display:inline-block;
                width:70px;
                height:70px;
                line-height:70px;
                background-color:{background};
                color:{color};
                border-radius:50%;
                font-size:32px;
                font-weight:bold;
            ">

                {icon}

            </span>

        </div>


        <!-- TITLE -->

        <h2 style="
            margin:0 0 26px;
            font-size:25px;
            text-align:center;
            color:#172033;
            line-height:1.4;
        ">

            {title}

        </h2>


        <!-- GREETING -->

        <p style="
            color:#334155;
            font-size:15px;
            line-height:1.7;
        ">

            Hello <strong>{name}</strong>,

        </p>

        <p style="
            color:#64748b;
            font-size:14px;
            line-height:1.8;
        ">

            {description}

        </p>


        <!-- CURRENT STATUS -->

        <div style="
            margin:26px 0;
            padding:26px 16px;
            background-color:{background};
            border:1px solid {color};
            border-radius:12px;
            text-align:center;
        ">

            <p style="
                margin:0;
                font-size:12px;
                font-weight:bold;
                color:#64748b;
                letter-spacing:1px;
            ">

                ORDER #{order_id}

            </p>

            <p style="
                margin:18px 0 8px;
                font-size:11px;
                font-weight:bold;
                color:#64748b;
                letter-spacing:1px;
            ">

                CURRENT STATUS

            </p>

            <p style="
                margin:0;
                font-size:30px;
                font-weight:bold;
                color:{color};
            ">

                {escape(status_display)}

            </p>

        </div>


        <!-- ORDER TRACKING -->

        {tracking_html}


        <!-- INFORMATION -->

        <div style="
            margin-top:26px;
            background-color:#f8fafc;
            border-left:3px solid #FF6B00;
            border-radius:6px;
            padding:16px;
        ">

            <p style="
                margin:0;
                color:#64748b;
                font-size:13px;
                line-height:1.7;
            ">

                Please log in to your TechNest account
                to view your complete order details.

            </p>

        </div>

    """

    return email_template(
        title,
        content
    )


# =========================================================
# TRACK PREVIOUS STATUS
# =========================================================

@receiver(pre_save, sender=Order)
def remember_previous_status(
    sender,
    instance,
    **kwargs
):

    instance._previous_order_status = None

    if instance.pk:

        instance._previous_order_status = (
            Order.objects
            .filter(pk=instance.pk)
            .values_list("status", flat=True)
            .first()
        )


# =========================================================
# ORDER CREATED / STATUS CHANGED
# =========================================================

@receiver(post_save, sender=Order)
def order_email_notification(
    sender,
    instance,
    created,
    **kwargs
):

    order_id = instance.pk

    recipient = instance.user.email

    # Do not send email if customer has no email.

    if not recipient:
        return


    # =====================================================
    # NEW ORDER CONFIRMATION
    # =====================================================

    if created:

        def send_confirmation():

            try:

                order = (
                    Order.objects
                    .prefetch_related("items")
                    .get(pk=order_id)
                )

            except Order.DoesNotExist:

                return

            products = "\n".join(
                (
                    f"- {item.product_name}"
                    f" ({item.ram or 'N/A'}, "
                    f"{item.storage or 'N/A'}, "
                    f"{item.color_name or 'N/A'})"
                    f" x {item.quantity}"
                    f" = BDT {item.line_total:,.2f}"
                )

                for item in order.items.all()
            )

            if order.payment_method == "cod":

                payment_note = (
                    "Payment Method: Cash on Delivery\n"
                    "Payment will be collected on delivery."
                )

            else:

                payment_note = (
                    "Payment Method: SSLCommerz\n"
                    "Please check your order page for "
                    "the latest payment status."
                )

            subject = (
                f"TechNest | Order #{order_id} Received"
            )

            delivery_charge = getattr(
                order,
                "delivery_charge",
                None
            )

            if delivery_charge is None:

                delivery_charge = (
                    order.total_amount
                    - order.subtotal
                    + order.discount_amount
                )

            # Plain-text email fallback.

            message = (
                f"Hello {order.shipping_name},\n\n"

                f"Thank you for shopping with TechNest!\n\n"

                f"We have received your order.\n\n"

                f"Order ID: #{order_id}\n"

                f"Order Status: "
                f"{order.get_status_display()}\n\n"

                f"ORDER ITEMS\n"
                f"-----------------------------\n"

                f"{products}\n\n"

                f"Subtotal: BDT {order.subtotal:,.2f}\n"

                f"Discount: BDT "
                f"{order.discount_amount:,.2f}\n"

                f"Delivery Charge: BDT "
                f"{delivery_charge:,.2f}\n"

                f"Total: BDT {order.total_amount:,.2f}\n\n"

                f"{payment_note}\n\n"

                f"Shipping Address:\n"
                f"{order.shipping_address}\n\n"

                f"Best regards,\n"
                f"The TechNest Team"
            )

            # Generate designed HTML email.

            html_message = generate_confirmation_html(
                order
            )

            send_order_email(
                recipient=recipient,
                subject=subject,
                message=message,
                order_id=order_id,
                html_message=html_message,
            )

        transaction.on_commit(
            send_confirmation,
            using=instance._state.db
        )

        return


    # =====================================================
    # ORDER STATUS CHANGE NOTIFICATION
    # =====================================================

    previous_status = getattr(
        instance,
        "_previous_order_status",
        None
    )

    if (
        previous_status is None
        or previous_status == instance.status
    ):

        return

    new_status = instance.get_status_display()

    status_value = instance.status

    shipping_name = instance.shipping_name

    def send_status_update():

        subject = (
            f"TechNest | Order #{order_id} - "
            f"{new_status}"
        )

        # Plain-text email fallback.

        message = (
            f"Hello {shipping_name},\n\n"

            f"Your TechNest order #{order_id} "
            f"status has been updated.\n\n"

            f"New Status: {new_status}\n\n"

            f"Please log in to your TechNest account "
            f"to view your order details.\n\n"

            f"Best regards,\n"
            f"The TechNest Team"
        )

        # Generate designed HTML email.

        html_message = generate_status_update_html(
            order_id=order_id,
            shipping_name=shipping_name,
            status=status_value,
            status_display=new_status,
        )

        send_order_email(
            recipient=recipient,
            subject=subject,
            message=message,
            order_id=order_id,
            html_message=html_message,
        )

    transaction.on_commit(
        send_status_update,
        using=instance._state.db
    )