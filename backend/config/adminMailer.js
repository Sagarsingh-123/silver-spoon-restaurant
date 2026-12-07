
import nodemailer from "nodemailer";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const getTransporter = () => {
  if (
    !process.env.EMAIL_USER ||
    !process.env.EMAIL_APP_PASSWORD
  ) {
    throw new Error("Email configuration is missing.");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });
};

const sendAdminInvitationEmail = async (admin, setupUrl) => {
  const transporter = getTransporter();

  await transporter.sendMail({
    from: `"Silver Spoon Restaurant" <${process.env.EMAIL_USER}>`,
    to: admin.email,
    subject: "Your Silver Spoon Admin Account Invitation",

    text: `Hello ${admin.name},

An admin account has been created for you at Silver Spoon Restaurant.

Create your password using this secure link:

${setupUrl}

This link expires in one hour and can only be used once.

Silver Spoon Restaurant`,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:10px;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(admin.name)},</h3>
        <p>Your admin account has been created successfully.</p>
        <p>Create your personal password using the secure link below.</p>
        <p style="margin:25px 0;">
          <a href="${escapeHtml(setupUrl)}"
             style="display:inline-block;background:#9b762f;color:#fff;padding:13px 22px;text-decoration:none;border-radius:6px;font-weight:bold;">
            Set Admin Password
          </a>
        </p>
        <p><b>Security:</b> This link expires in one hour and can only be used once.</p>
        <p>If you were not expecting this invitation, ignore this email.</p>
        <p>Silver Spoon Restaurant</p>
      </div>
    `,
  });
};

const sendOwnershipTransferEmail = async (
  admin,
  acceptUrl,
  currentOwnerName
) => {
  const transporter = getTransporter();

  await transporter.sendMail({
    from: `"Silver Spoon Restaurant" <${process.env.EMAIL_USER}>`,
    to: admin.email,
    subject: "Silver Spoon Restaurant - Ownership Transfer Request",

    text: `Hello ${admin.name},

${currentOwnerName} has invited you to become the Owner of Silver Spoon Restaurant.

If you accept, your account will become the Owner account and the previous Owner will become a Developer.

Review and accept using this secure link:

${acceptUrl}

This link expires in 30 minutes and can only be used once.

If you did not expect this request, ignore this email.

Silver Spoon Restaurant`,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:10px;">
        <h2 style="color:#9b762f;">Silver Spoon Restaurant</h2>
        <h3>Hello ${escapeHtml(admin.name)},</h3>
        <p><b>${escapeHtml(currentOwnerName)}</b> has invited you to become the Owner of Silver Spoon Restaurant.</p>
        <p>If you accept, your account will become the Owner account and the previous Owner will become a Developer.</p>
        <p style="margin:25px 0;">
          <a href="${escapeHtml(acceptUrl)}"
             style="display:inline-block;background:#9b762f;color:#fff;padding:13px 22px;text-decoration:none;border-radius:6px;font-weight:bold;">
            Accept Ownership
          </a>
        </p>
        <p><b>Security:</b> This link expires in 30 minutes and can only be used once.</p>
        <p>If you did not expect this request, ignore this email.</p>
        <p>Silver Spoon Restaurant</p>
      </div>
    `,
  });
};

export {
  sendAdminInvitationEmail,
  sendOwnershipTransferEmail,
};
