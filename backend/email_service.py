"""
NeuroDetect Email Notification Service.
Sends genuine, production-grade SMTP emails with HTML & Plain-Text templates.
Compatible with Gmail SMTP, SendGrid, Amazon SES, Mailgun, and custom institutional relays.
Gracefully handles unconfigured SMTP without crashing while logging accurate delivery status.
"""
from __future__ import annotations

import email.utils
import logging
import os
import smtplib
import ssl
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Dict, Optional, Tuple

logger = logging.getLogger("neurodetect.email")

# ── Environment Configurations (read dynamically so .env loads first) ────────

def _smtp_host() -> str:
    return os.environ.get("SMTP_HOST", "")

def _smtp_port() -> int:
    return int(os.environ.get("SMTP_PORT", "587"))

def _smtp_username() -> str:
    return os.environ.get("SMTP_USERNAME", "")

def _smtp_password() -> str:
    return os.environ.get("SMTP_PASSWORD", "")

def _smtp_from_email() -> str:
    return os.environ.get("SMTP_FROM_EMAIL", "notifications@neurodetect.org")

def _smtp_from_name() -> str:
    return os.environ.get("SMTP_FROM_NAME", "NeuroDetect Clinical Consortium")

def _smtp_use_tls() -> bool:
    return os.environ.get("SMTP_USE_TLS", "true").lower() in ("true", "1", "yes")

def _frontend_url() -> str:
    return os.environ.get("FRONTEND_URL", "https://swastik-sk.github.io/neurodetect").rstrip("/")

# Legacy module-level aliases (kept for any direct references)
SMTP_HOST = ""
SMTP_PORT = 587
SMTP_USERNAME = ""
SMTP_PASSWORD = ""
SMTP_FROM_EMAIL = "notifications@neurodetect.org"
SMTP_FROM_NAME = "NeuroDetect Clinical Consortium"
SMTP_USE_TLS = True
FRONTEND_URL = "https://swastik-sk.github.io/neurodetect"


def _brevo_api_key() -> str:
    return os.environ.get("BREVO_API_KEY", "").strip()

def _resend_api_key() -> str:
    return os.environ.get("RESEND_API_KEY", "").strip()

def is_smtp_configured() -> bool:
    """Return True if an HTTPS email provider (Brevo/Resend) or real SMTP credentials are configured."""
    if _brevo_api_key() or _resend_api_key():
        return True
    return bool(_smtp_host() and (_smtp_username() or _smtp_port() == 25))


def _send_via_brevo(
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str,
) -> Tuple[bool, str]:
    import requests

    try:
        res = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": _brevo_api_key(),
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            json={
                "sender": {"name": _smtp_from_name(), "email": _smtp_from_email()},
                "to": [{"email": to_email}],
                "subject": subject,
                "htmlContent": html_body,
                "textContent": text_body,
            },
            timeout=12.0,
        )
        if 200 <= res.status_code < 300:
            logger.info(f"Email delivered via Brevo HTTPS API to {to_email}: '{subject}'")
            return True, "Email dispatched successfully via Brevo HTTPS relay."
        err_msg = f"Brevo API error ({res.status_code}): {res.text[:240]}"
        logger.error(err_msg)
        return False, err_msg
    except Exception as exc:
        err_msg = f"Brevo HTTPS transmission failed: {str(exc)}"
        logger.error(err_msg)
        return False, err_msg


def _send_via_resend(
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str,
) -> Tuple[bool, str]:
    import requests

    try:
        from_header = f"{_smtp_from_name()} <{_smtp_from_email()}>"
        res = requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {_resend_api_key()}",
                "Content-Type": "application/json",
            },
            json={
                "from": from_header,
                "to": [to_email],
                "subject": subject,
                "html": html_body,
                "text": text_body,
            },
            timeout=12.0,
        )
        if 200 <= res.status_code < 300:
            logger.info(f"Email delivered via Resend HTTPS API to {to_email}: '{subject}'")
            return True, "Email dispatched successfully via Resend HTTPS relay."
        err_msg = f"Resend API error ({res.status_code}): {res.text[:240]}"
        logger.error(err_msg)
        return False, err_msg
    except Exception as exc:
        err_msg = f"Resend HTTPS transmission failed: {str(exc)}"
        logger.error(err_msg)
        return False, err_msg


# ── Core Email Dispatcher ─────────────────────────────────────────────────────

def send_email(
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str,
) -> Tuple[bool, str]:
    """
    Sends an email via HTTPS API (Brevo/Resend, required on Render free tier) or SMTP.
    Returns: (success: bool, status_message: str)
    """
    if _brevo_api_key():
        return _send_via_brevo(to_email, subject, html_body, text_body)
    if _resend_api_key():
        return _send_via_resend(to_email, subject, html_body, text_body)

    if not is_smtp_configured():
        logger.warning(
            f"SMTP not configured (SMTP_HOST empty). Email to {to_email} with subject '{subject}' was not dispatched."
        )
        return False, "SMTP server not configured. Please configure SMTP_HOST and credentials in backend environment."

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = email.utils.formataddr((_smtp_from_name(), _smtp_from_email()))
    msg["To"] = to_email
    msg["Date"] = email.utils.formatdate(localtime=True)
    msg["Message-ID"] = email.utils.make_msgid(domain="neurodetect.org")

    # Plain text fallback first, HTML second
    part_text = MIMEText(text_body, "plain", "utf-8")
    part_html = MIMEText(html_body, "html", "utf-8")
    msg.attach(part_text)
    msg.attach(part_html)

    host = _smtp_host()
    port = _smtp_port()
    username = _smtp_username()
    password = _smtp_password()
    use_tls = _smtp_use_tls()
    from_email = _smtp_from_email()

    try:
        if port == 465:
            # SSL
            context = ssl.create_default_context()
            with smtplib.SMTP_SSL(host, port, context=context, timeout=12.0) as server:
                if username and password:
                    server.login(username, password)
                server.sendmail(from_email, [to_email], msg.as_string())
        else:
            # TLS (Standard for Gmail port 587, SendGrid, etc.)
            with smtplib.SMTP(host, port, timeout=12.0) as server:
                server.ehlo()
                if use_tls:
                    context = ssl.create_default_context()
                    server.starttls(context=context)
                    server.ehlo()
                if username and password:
                    server.login(username, password)
                server.sendmail(from_email, [to_email], msg.as_string())

        logger.info(f"Email successfully delivered to {to_email}: '{subject}'")
        return True, "Email dispatched successfully via institutional SMTP relay."

    except Exception as exc:
        err_msg = f"SMTP transmission failed: {str(exc)}"
        logger.error(err_msg)
        return False, err_msg


# ── Botanical Editorial HTML Email Layout ────────────────────────────────────

def _render_editorial_email(
    title: str,
    preheader: str,
    headline: str,
    lead_paragraph: str,
    details_box_html: str,
    action_button_text: Optional[str] = None,
    action_button_url: Optional[str] = None,
    security_notice: str = "",
) -> str:
    btn_html = ""
    if action_button_text and action_button_url:
        btn_html = f"""
        <table border="0" cellpadding="0" cellspacing="0" style="margin: 28px 0 24px 0;">
          <tr>
            <td align="center" style="border-radius: 2px; background-color: #5D8277;">
              <a href="{action_button_url}" target="_blank" style="font-family: 'Inter', -apple-system, sans-serif; font-size: 13px; font-weight: 500; color: #FFFFFF; text-decoration: none; padding: 12px 26px; display: inline-block; letter-spacing: 0.04em;">
                {action_button_text} &rarr;
              </a>
            </td>
          </tr>
        </table>
        """

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <style>
    body {{ margin: 0; padding: 0; background-color: #F6F4EF; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased; color: #353A36; }}
    table {{ border-collapse: collapse; }}
    a {{ color: #5D8277; text-decoration: underline; }}
  </style>
</head>
<body style="margin: 0; padding: 32px 16px; background-color: #F6F4EF;">
  <!-- Preheader -->
  <span style="display: none !important; visibility: hidden; opacity: 0; color: transparent; height: 0; width: 0;">{preheader}</span>

  <center>
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #FFFFFF; border: 1px solid #E2DDD5; border-radius: 2px; box-shadow: 0 4px 20px rgba(53,58,54,0.04);">
      
      <!-- Header with Botanical Accent -->
      <tr>
        <td style="padding: 32px 36px 20px 36px; border-bottom: 1px solid #ECE7DF;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td>
                <div style="font-family: 'JetBrains Mono', monospace, Courier; font-size: 10px; text-transform: uppercase; letter-spacing: 0.2em; color: #789483; margin-bottom: 6px;">
                  § NEUROLOGICAL ASSESSMENT & COHORT ARCHIVE
                </div>
                <div style="font-family: 'Georgia', serif; font-size: 24px; font-weight: normal; color: #353A36; letter-spacing: -0.01em;">
                  NeuroDetect<span style="color: #5D8277; font-style: italic;">.ai</span>
                </div>
              </td>
              <td align="right" valign="top">
                <span style="display: inline-block; padding: 4px 8px; font-family: 'JetBrains Mono', monospace; font-size: 9px; text-transform: uppercase; letter-spacing: 0.1em; background-color: #E3EBE4; color: #5D8277; border: 1px solid #D1DCD3;">
                  Institutional
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Main Body -->
      <tr>
        <td style="padding: 36px 36px 24px 36px;">
          <h1 style="margin: 0 0 14px 0; font-family: 'Georgia', serif; font-size: 26px; font-weight: normal; color: #353A36; line-height: 1.25;">
            {headline}
          </h1>
          <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #6F7570;">
            {lead_paragraph}
          </p>

          <!-- Details Box -->
          {details_box_html}

          <!-- Action Button -->
          {btn_html}

          <!-- Security Reminder -->
          <div style="margin-top: 28px; padding: 14px 16px; background-color: #FAF9F6; border-left: 3px solid #789483; font-size: 11px; line-height: 1.5; color: #858983;">
            <strong style="color: #353A36; font-family: 'JetBrains Mono', monospace; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">
              Security & Research Protocol
            </strong>
            {security_notice or "NeuroDetect never asks for your password via email. If you did not initiate this request, please contact your institutional security team."}
          </div>
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="padding: 24px 36px; background-color: #FAF9F6; border-top: 1px solid #ECE7DF; font-size: 11px; line-height: 1.5; color: #858983; font-family: 'Inter', sans-serif;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td>
                <p style="margin: 0 0 4px 0; font-weight: 500; color: #353A36;">NeuroDetect AI Consortium</p>
                <p style="margin: 0; font-size: 10px; color: #858983;">Electrophysiological Cognitive Assessment &amp; Longitudinal OASIS Research Protocol.</p>
                <p style="margin: 6px 0 0 0; font-size: 10px; color: #858983;">
                  Platform: <a href="{_frontend_url()}" target="_blank" style="color: #5D8277;">{_frontend_url()}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>

    </table>
  </center>
</body>
</html>"""


# ── Specific Transactional Email Builders ─────────────────────────────────────

def send_registration_confirmation_email(user: dict) -> Tuple[bool, str]:
    """
    Sends institutional welcome email containing User ID, organization, and platform link.
    Never includes password or hashes.
    """
    subject = "Welcome to NeuroDetect — Registration Successful"
    preheader = f"Your institutional registration ({user.get('user_id')}) is confirmed."
    headline = "Welcome to the NeuroDetect Research Consortium"
    lead = (
        f"Dear {user.get('name')}, your clinical investigator account has been successfully "
        "enrolled. You now have access to the 10-20 EEG montage workspace, spectral biomarker pipeline, "
        "and longitudinal cognitive decline screening platform."
    )

    created_str = user.get("created_at", "Just now")
    verification_token = user.get("verification_token")
    verify_url = f"{_frontend_url()}?verify={verification_token}" if verification_token else _frontend_url()
    login_url = f"{_frontend_url()}?action=login"
    verify_banner_html = (
        '<div style="margin: 16px 0; padding: 14px 16px; background-color: #E3EBE4; '
        'border: 1px solid #D1DCD3; font-size: 12px; color: #353A36;">'
        '<strong>Email Verification Required:</strong> Please '
        f'<a href="{verify_url}" target="_blank" style="color: #5D8277; font-weight: 600;">'
        'verify your institutional email address</a> (link expires in 48 hours).</div>'
        if verification_token
        else ""
    )
    verify_text_block = (
        f"\nVerify your institutional email address (expires in 48 hours):\n{verify_url}\n"
        if verification_token
        else ""
    )

    details_box = f"""
    <div style="background-color: #FAF9F6; border: 1px solid #E2DDD5; border-radius: 2px; padding: 20px 22px; margin: 20px 0;">
      <div style="font-family: 'JetBrains Mono', monospace; font-size: 10px; text-transform: uppercase; letter-spacing: 0.16em; color: #789483; margin-bottom: 12px; border-bottom: 1px solid #ECE7DF; padding-bottom: 8px;">
        Institutional Account Record
      </div>
      <table border="0" cellpadding="4" cellspacing="0" width="100%" style="font-size: 12px; color: #353A36;">
        <tr>
          <td width="35%" style="color: #858983; font-family: 'JetBrains Mono', monospace; font-size: 11px;">Unique User ID:</td>
          <td><strong style="color: #5D8277; font-family: 'JetBrains Mono', monospace; font-size: 13px;">{user.get('user_id')}</strong></td>
        </tr>
        <tr>
          <td style="color: #858983; font-family: 'JetBrains Mono', monospace; font-size: 11px;">Registered Email:</td>
          <td><strong>{user.get('email')}</strong></td>
        </tr>
        <tr>
          <td style="color: #858983; font-family: 'JetBrains Mono', monospace; font-size: 11px;">Institution:</td>
          <td>{user.get('institution', 'Independent Medical Institute')}</td>
        </tr>
        <tr>
          <td style="color: #858983; font-family: 'JetBrains Mono', monospace; font-size: 11px;">Designation / Role:</td>
          <td>{user.get('designation', 'Clinical Researcher')} ({user.get('role', 'researcher').capitalize()})</td>
        </tr>
        <tr>
          <td style="color: #858983; font-family: 'JetBrains Mono', monospace; font-size: 11px;">Account Status:</td>
          <td><span style="color: #5D8277; font-weight: 600;">Active</span></td>
        </tr>
        <tr>
          <td style="color: #858983; font-family: 'JetBrains Mono', monospace; font-size: 11px;">Enrolled At:</td>
          <td style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #6F7570;">{created_str}</td>
        </tr>
      </table>
    </div>
    {verify_banner_html}
    """

    html = _render_editorial_email(
        title=subject,
        preheader=preheader,
        headline=headline,
        lead_paragraph=lead,
        details_box_html=details_box,
        action_button_text="Enter NeuroDetect Workstation",
        action_button_url=login_url,
        security_notice=(
            "Your login credentials are protected under PBKDF2-HMAC-SHA256 encryption. "
            "Never share your account information or authorization tokens with third parties."
        ),
    )

    text = f"""Welcome to NeuroDetect — Registration Successful

Dear {user.get('name')},

Your institutional research account has been confirmed.

ACCOUNT DETAILS:
- Unique User ID: {user.get('user_id')}
- Registered Email: {user.get('email')}
- Institution: {user.get('institution')}
- Designation: {user.get('designation')}
- Status: Active
- Registration Timestamp: {created_str}

You may access the platform and login to the clinical workstation here:
{login_url}
{verify_text_block}
Security Notice:
NeuroDetect never sends passwords through email. All data is processed under institutional privacy guidelines.
"""

    return send_email(user["email"], subject, html, text)


def send_email_verification_link(user: dict, token: str) -> Tuple[bool, str]:
    """Sends verification link with secure expiring token."""
    subject = "Verify Your NeuroDetect Institutional Email"
    verify_url = f"{_frontend_url()}?verify={token}"

    lead = (
        f"Hello {user.get('name')}, please verify your institutional email address ({user.get('email')}) "
        "to complete research protocol authorization and unlock full dataset export permissions."
    )

    details_box = f"""
    <div style="background-color: #FAF9F6; border: 1px solid #E2DDD5; border-radius: 2px; padding: 18px 20px; margin: 20px 0;">
      <p style="margin: 0; font-size: 13px; color: #353A36;">
        Verification Token: <code style="background-color: #E3EBE4; padding: 2px 6px; font-family: 'JetBrains Mono', monospace; color: #5D8277;">{token[:12]}...</code>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 11px; color: #858983;">
        This token is valid for 48 hours and can only be used once.
      </p>
    </div>
    """

    html = _render_editorial_email(
        title=subject,
        preheader="Confirm your email to enable complete research dossier exports.",
        headline="Verify Your Research Email Address",
        lead_paragraph=lead,
        details_box_html=details_box,
        action_button_text="Verify Email Address",
        action_button_url=verify_url,
        security_notice="If you did not register for NeuroDetect, no further action is required.",
    )

    text = f"""Verify Your NeuroDetect Institutional Email

Hello {user.get('name')},

Please verify your institutional email address by visiting this link:
{verify_url}

This link is valid for 48 hours.
"""
    return send_email(user["email"], subject, html, text)


def send_password_reset_email(user: dict, token: str) -> Tuple[bool, str]:
    """Sends password reset link with single-use expiring token."""
    subject = "NeuroDetect — Password Reset Authorization"
    reset_url = f"{_frontend_url()}?reset={token}"

    lead = (
        f"A password reset request was initiated for institutional account {user.get('email')} "
        f"({user.get('user_id')}). Click below to securely create a new password."
    )

    details_box = f"""
    <div style="background-color: #FAF9F6; border: 1px solid #E2DDD5; border-radius: 2px; padding: 18px 20px; margin: 20px 0;">
      <p style="margin: 0; font-size: 12px; color: #353A36; line-height: 1.5;">
        This link expires in <strong>2 hours</strong> and will become invalid once used.
        All active sessions will be terminated automatically upon password change.
      </p>
    </div>
    """

    html = _render_editorial_email(
        title=subject,
        preheader="Authorize your password reset request.",
        headline="Institutional Password Reset Request",
        lead_paragraph=lead,
        details_box_html=details_box,
        action_button_text="Reset Account Password",
        action_button_url=reset_url,
        security_notice="If you did not request a password reset, immediately notify your laboratory administrator.",
    )

    text = f"""NeuroDetect — Password Reset Request

Hello {user.get('name')},

A password reset request was initiated for your account. You can create a new password using this link:
{reset_url}

This link expires in 2 hours and can only be used once.
"""
    return send_email(user["email"], subject, html, text)


def send_login_security_alert(user: dict, ip_address: str, user_agent: str) -> Tuple[bool, str]:
    """Optional security notification sent on new login."""
    subject = "Security Notice: New Session on NeuroDetect"
    lead = (
        f"Your NeuroDetect account ({user.get('email')}) was signed into from a new session. "
        "Details are recorded below for your research audit compliance."
    )

    details_box = f"""
    <div style="background-color: #FAF9F6; border: 1px solid #E2DDD5; border-radius: 2px; padding: 16px 20px; margin: 18px 0; font-size: 12px;">
      <p style="margin: 0 0 6px 0;"><strong>IP Address:</strong> {ip_address or 'Standard Local'}</p>
      <p style="margin: 0 0 6px 0;"><strong>Device / Browser:</strong> {user_agent or 'Desktop Client'}</p>
      <p style="margin: 0;"><strong>Timestamp (UTC):</strong> {email.utils.formatdate(localtime=True)}</p>
    </div>
    """

    html = _render_editorial_email(
        title=subject,
        preheader="Security notification regarding your NeuroDetect account session.",
        headline="New Session Notification",
        lead_paragraph=lead,
        details_box_html=details_box,
        action_button_text="Review Account Activity",
        action_button_url=f"{_frontend_url()}?view=history",
        security_notice="If you did not sign in, change your password immediately and terminate active sessions.",
    )

    text = f"""Security Notice: New Session on NeuroDetect

Account: {user.get('email')} ({user.get('user_id')})
IP Address: {ip_address}
Device: {user_agent}
Time: {email.utils.formatdate(localtime=True)}

If this was not you, please access {_frontend_url()} and reset your password.
"""
    return send_email(user["email"], subject, html, text)
