export function handleWhatsAppDispatchResult(res, toast, fallbackLabel = 'WhatsApp message') {
  if (res.channel === 'CLOUD_API') {
    if (res.status === 'SENT') {
      toast.success(
        `${fallbackLabel} delivered via WhatsApp Cloud API${res.pdfAttached ? ' (PDF attached)' : ''}`
      );
      return;
    }
    toast.error(`Cloud API delivery failed (${res.errorMessage || 'Unknown error'}). Opening WhatsApp fallback...`);
    if (res.whatsappUrl) {
      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
    }
    return;
  }

  toast.success(`${fallbackLabel} prepared for WhatsApp`);
  if (res.whatsappUrl) {
    window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
  }
}
