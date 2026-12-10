import { Card } from '../ui/Card';

export function AdminSecuritySection() {
  return <Card as="section" aria-labelledby="admin-security-heading">
    <h3 id="admin-security-heading" className="text-base font-semibold text-app">Account security</h3>
    <p className="mt-2 text-sm text-muted">Sign-in uses your email and password.</p>
  </Card>;
}
