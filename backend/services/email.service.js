const emailjs = require('@emailjs/nodejs');
const { EmailJSResponseStatus } = emailjs;
const { emailConfig, getMissingEmailConfig } = require('../config/email.config');

/**
 * Sends a feature request notification email using the official EmailJS server-side SDK.
 * Maps validated feature request fields to the EmailJS template variables.
 */
async function sendFeatureRequestEmail({ name, email, phone, request_description }) {
  const missing = getMissingEmailConfig();
  if (!emailConfig.serviceId || !emailConfig.templateId || !emailConfig.publicKey) {
    console.error(`[EmailJS] Missing required configuration: ${missing.join(', ')}`);
    const configError = new Error('Email service is not properly configured.');
    configError.statusCode = 500;
    throw configError;
  }

  const templateParams = {
    name,
    email,
    phone: phone || 'Not provided',
    request_description,
  };

  const authOptions = {
    publicKey: emailConfig.publicKey,
    ...(emailConfig.privateKey ? { privateKey: emailConfig.privateKey } : {}),
  };

  console.log(
    `[EmailJS] Sending feature request notification (template=${emailConfig.templateId}, privateKeyConfigured=${Boolean(emailConfig.privateKey)})`
  );

  try {
    const response = await emailjs.send(
      emailConfig.serviceId,
      emailConfig.templateId,
      templateParams,
      authOptions
    );

    console.log(
      `[EmailJS] Response received: status=${response.status} text=${response.text}`
    );

    if (response.status < 200 || response.status >= 300) {
      const deliveryError = new Error('Email provider rejected the request.');
      deliveryError.statusCode = 502;
      throw deliveryError;
    }

    return response;
  } catch (error) {
    if (error instanceof EmailJSResponseStatus) {
      console.error(
        `[EmailJS] Delivery error: status=${error.status} message=${error.text || 'Unknown error'}`
      );
      const deliveryError = new Error('Email provider failed to deliver message.');
      deliveryError.statusCode = 502;
      throw deliveryError;
    }

    console.error(`[EmailJS] Unexpected error: ${error.message}`);
    throw error;
  }
}

module.exports = {
  sendFeatureRequestEmail,
};
