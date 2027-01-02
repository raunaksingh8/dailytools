const emailConfig = {
  serviceId: process.env.EMAILJS_SERVICE_ID?.trim() || '',
  templateId: process.env.EMAILJS_FEATURE_TEMPLATE_ID?.trim() || 'template_q4vup1c',
  publicKey: process.env.EMAILJS_PUBLIC_KEY?.trim() || '',
  privateKey: process.env.EMAILJS_PRIVATE_KEY?.trim() || '',
};

/**
 * Checks whether required EmailJS credentials are configured.
 * Returns a list of missing environment variable names without exposing values.
 */
function getMissingEmailConfig() {
  const missing = [];

  if (!emailConfig.serviceId) missing.push('EMAILJS_SERVICE_ID');
  if (!emailConfig.templateId) missing.push('EMAILJS_FEATURE_TEMPLATE_ID');
  if (!emailConfig.publicKey) missing.push('EMAILJS_PUBLIC_KEY');
  if (!emailConfig.privateKey) missing.push('EMAILJS_PRIVATE_KEY');

  return missing;
}

module.exports = {
  emailConfig,
  getMissingEmailConfig,
};
