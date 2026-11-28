/* Lumina front-end settings. Edit this one file when the API address changes.
   After editing, redeploy (or refresh) the site. */
window.LUMINA_CONFIG = {
  // Address of the Lumina backend, with no trailing slash.
  // Local test on the VM:      'http://127.0.0.1:8000'
  // Through a Cloudflare Tunnel: 'https://something.trycloudflare.com'
  API_BASE: 'https://api.kameleontech.online',

  // Only needed if DEMO_TOKEN is set in the backend's .env (it is visible to anyone who views the page).
  DEMO_TOKEN: ''
};
