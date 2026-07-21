/**
 * Email API utility for communicating with the backend email service
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || `http://${window.location.hostname}:5000/api`;

export const emailAPI = {
  /**
   * Send payment confirmation email
   */
  sendPaymentConfirmation: async (customerId, paymentId, amount) => {
    const response = await fetch(`${API_BASE_URL}/send-payment-confirmation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId, paymentId, amount }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to send email');
    return data;
  },

  /**
   * Send broadcast email to multiple customers
   */
  sendBroadcast: async (userId, customerIds, subject, message) => {
    const response = await fetch(`${API_BASE_URL}/send-broadcast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, customerIds, subject, message }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to send email');
    return data;
  },

  /**
   * Send monthly report email
   */
  sendMonthlyReport: async (reportId) => {
    const response = await fetch(`${API_BASE_URL}/send-monthly-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to send email');
    return data;
  },
};
