import { Doctor, Order } from '../types';

class NotificationService {
  private simulateDelay = (ms = 750) => new Promise(res => setTimeout(res, ms));

  /**
   * Simulates sending an email to a doctor upon order completion.
   * In a real application, this would use an email API (e.g., SendGrid, Mailgun).
   * @param doctor - The doctor to notify.
   * @param order - The completed order.
   */
  async sendOrderCompletionEmail(doctor: Doctor, order: Order): Promise<void> {
    await this.simulateDelay();

    if (!order.uploadedFiles || order.uploadedFiles.length === 0) {
        console.warn(`[Notification Service] Did not send email for order #${order.orderId} because no files were found.`);
        return;
    }
    
    const fileList = this.getFileListString(order);

    const emailContent = `
--- SIMULATING EMAIL NOTIFICATION ---
To: ${doctor.email}
Subject: [COMPLETED] Order #${order.orderId} for patient ${order.patientName}

Dear ${doctor.name},

We are pleased to inform you that your order for patient "${order.patientName}" (ID: ${order.patientId}) is now complete.

The following files are attached for your review:
${fileList}

You can view the full order details on the Romdent Clinic Manager dashboard.

Thank you,
The Romdent Team
-----------------------------------
`;

    console.log(emailContent);
  }

  async sendFilesLinkEmailToDoctor(doctor: Doctor, order: Order): Promise<void> {
    await this.simulateDelay(600);
    if (!order.uploadedFiles || order.uploadedFiles.length === 0) {
      console.warn(`[Notification Service] Did not send files link email for order #${order.orderId} to doctor ${doctor.name} because no files were found.`);
      return;
    }

    const subject = `Files for Patient: ${order.patientName} (Order #${order.orderId})`;
    const body = `Dear ${doctor.name},\n\nAs requested, here are the files for your patient, ${order.patientName}:\n\n${this.getFileListString(order)}\n\n(In a real app, these would be secure download links).`;

    const emailContent = `
--- SIMULATING EMAIL NOTIFICATION ---
To: ${doctor.email}
Subject: ${subject}

${body}

Thank you,
The Romdent Team
-----------------------------------
`;
    console.log(emailContent);
  }

  // --- Patient Facing Emails ---

  private async sendPatientNotification(patientEmail: string, subject: string, body: string): Promise<void> {
    await this.simulateDelay(600);
    const emailContent = `
--- SIMULATING EMAIL NOTIFICATION ---
To: ${patientEmail}
Subject: ${subject}

${body}

Thank you,
The Romdent Team
-----------------------------------
`;
    console.log(emailContent);
  }

  private getFileListString(order: Order): string {
    if (!order.uploadedFiles || order.uploadedFiles.length === 0) return 'No files are available.';
    return order.uploadedFiles
        .map(file => `- ${file.fileName} (Type: ${file.scanType.split('(')[0].trim()})`)
        .join('\n');
  }

  async sendOrderCompletionEmailToPatient(order: Order): Promise<void> {
    if (!order.email) {
        console.warn(`[Notification Service] Cannot send completion email to patient for order #${order.orderId}: no email on file.`);
        return;
    }
    const subject = `[COMPLETED] Your Romdent Clinic Order for ${order.patientName}`;
    const body = `Dear ${order.patientName},\n\nWe are pleased to inform you that your imaging order is now complete.\n\nThe following files are available for download:\n${this.getFileListString(order)}\n\nYou can contact your referring doctor to discuss the results.`;
    await this.sendPatientNotification(order.email, subject, body);
  }

  async sendFilesLinkEmail(order: Order): Promise<void> {
    if (!order.email) {
        console.warn(`[Notification Service] Cannot send files link email to patient for order #${order.orderId}: no email on file.`);
        return;
    }
    const subject = `Your Files from Romdent Clinic`;
    const body = `Dear ${order.patientName},\n\nAs requested, here are the files from your recent imaging order:\n\n${this.getFileListString(order)}\n\n(In a real app, these would be secure download links).`;
    await this.sendPatientNotification(order.email, subject, body);
  }

  async sendAppointmentReminderEmail(order: Order, appointmentDate: string): Promise<void> {
    if (!order.email) {
        console.warn(`[Notification Service] Cannot send appointment reminder email to patient for order #${order.orderId}: no email on file.`);
        return;
    }
    const subject = `Appointment Reminder from Romdent Clinic`;
    const body = `Dear ${order.patientName},\n\nThis is a friendly reminder for your upcoming appointment at Romdent Clinic on ${appointmentDate}.`;
    await this.sendPatientNotification(order.email, subject, body);
  }

  async sendCustomEmail(order: Order, subject: string, customBody: string): Promise<void> {
    if (!order.email) {
        console.warn(`[Notification Service] Cannot send custom email to patient for order #${order.orderId}: no email on file.`);
        return;
    }
    await this.sendPatientNotification(order.email, subject, customBody);
  }
}

export const notificationService = new NotificationService();