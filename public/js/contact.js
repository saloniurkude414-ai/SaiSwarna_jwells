(async () => {
  await SaiSwarna.ready;
  const { api, toast, getSettings, getUser } = SaiSwarna;
  const settings = getSettings();
  const user = getUser();

  if (settings.showroom_address) document.getElementById('ct-address').textContent = settings.showroom_address;
  if (settings.showroom_phone) document.getElementById('ct-phone').textContent = settings.showroom_phone;
  if (settings.showroom_email) document.getElementById('ct-email').textContent = settings.showroom_email;
  if (settings.showroom_hours) document.getElementById('ct-hours').textContent = settings.showroom_hours;

  if (user) {
    document.getElementById('ct-name').value = user.name || '';
    document.getElementById('ct-form-email').value = user.email || '';
    document.getElementById('ct-form-phone').value = user.phone || '';
  }

  document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('ct-submit');
    btn.disabled = true;
    btn.textContent = 'Submitting...';
    try {
      const res = await api('/api/enquiries', {
        method: 'POST',
        body: {
          name: document.getElementById('ct-name').value.trim(),
          phone: document.getElementById('ct-form-phone').value.trim(),
          email: document.getElementById('ct-form-email').value.trim(),
          subject: document.getElementById('ct-subject').value,
          message: document.getElementById('ct-message').value.trim()
        }
      });
      toast(res.message);
      e.target.reset();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Submit Enquiry';
    }
  });
})();
