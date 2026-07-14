# SSL Certificates Placeholder

Place your production SSL certificate and private key files here.

Example:
- `/etc/nginx/certs/live/crm.local/fullchain.pem`
- `/etc/nginx/certs/live/crm.local/privkey.pem`

For Let's Encrypt, you can mount `/etc/letsencrypt` from the host system:
`- /etc/letsencrypt:/etc/nginx/certs:ro`
