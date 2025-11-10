import { Order } from '../types';

class SmsService {
  private simulateDelay = (ms = 500) => new Promise(res => setTimeout(res, ms));

  /**
   * Simulates sending an SMS to a patient upon order completion.
   * In a real application, this would use an SMS API (e.g., Twilio).
   * @param order - The completed order.
   */
  async sendOrderCompletionSms(order: Order): Promise<{ success: boolean; message: string }> {
    await this.simulateDelay();

    if (!order.phone) {
        const warning = `[SMS Service] Did not send SMS for order #${order.orderId} because no patient phone number was provided.`;
        console.warn(warning);
        return { success: false, message: 'No patient phone number on file.' };
    }

    // A mock URL shortener would be used in a real app.
    const mockDownloadLink = `https://romdent.clinic/download/${order.orderId}-${Math.random().toString(36).substring(2, 8)}`;

    const smsContent = `
--- SIMULATING SMS NOTIFICATION ---
To: ${order.phone}
Message: Good news from Romdent Clinic! Your imaging order for ${order.patientName} is complete. You can securely view and download your files here: ${mockDownloadLink}
-----------------------------------
`;

    console.log(smsContent);
    return { success: true, message: 'SMS sent successfully.' };
  }

  async sendFilesLinkSms(order: Order): Promise<{ success: boolean; message: string }> {
    await this.simulateDelay();
    if (!order.phone) {
      console.warn(`[SMS Service] Did not send files link SMS for order #${order.orderId}: no phone number.`);
      return { success: false, message: 'No patient phone number on file.' };
    }
    const mockDownloadLink = `https://romdent.clinic/download/${order.orderId}-${Math.random().toString(36).substring(2, 8)}`;
    const smsContent = `
--- SIMULATING SMS NOTIFICATION ---
To: ${order.phone}
Message: Here are the files for your recent scan at Romdent Clinic. You can securely download them here: ${mockDownloadLink}
-----------------------------------
`;
    console.log(smsContent);
    return { success: true, message: 'SMS sent successfully.' };
  }

  async sendAppointmentReminderSms(order: Order, appointmentDate: string): Promise<{ success: boolean; message: string }> {
      await this.simulateDelay();
      if (!order.phone) {
          console.warn(`[SMS Service] Did not send appointment reminder for order #${order.orderId}: no phone number.`);
          return { success: false, message: 'No patient phone number on file.' };
      }
      const smsContent = `
--- SIMULATING SMS NOTIFICATION ---
To: ${order.phone}
Message: This is a reminder of your appointment at Romdent Clinic on ${appointmentDate}.
-----------------------------------
`;
      console.log(smsContent);
      return { success: true, message: 'SMS sent successfully.' };
  }

  async sendCustomSms(order: Order, message: string): Promise<{ success: boolean; message: string }> {
      await this.simulateDelay();
      if (!order.phone) {
          console.warn(`[SMS Service] Did not send custom SMS for order #${order.orderId}: no phone number.`);
          return { success: false, message: 'No patient phone number on file.' };
      }
      const smsContent = `
--- SIMULATING SMS NOTIFICATION ---
To: ${order.phone}
Message: ${message}
-----------------------------------
`;
      console.log(smsContent);
      return { success: true, message: 'SMS sent successfully.' };
  }

}

export const smsService = new SmsService();
