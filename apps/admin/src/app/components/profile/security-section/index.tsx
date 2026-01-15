import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Badge,
} from '@my-workspace/ui';
import { Shield, Smartphone, MapPin, Monitor, CheckCircle2, XCircle } from 'lucide-react';
import { sampleUserSecurity } from '@/lib/sample-data';

/**
 * Security section of user profile
 * Displays security settings, active sessions, and login history
 */
export function SecuritySection() {
  const security = sampleUserSecurity;

  return (
    <div className="space-y-6">
      {/* Two-Factor Authentication */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription>
            Add an extra layer of security to your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Status</p>
              <p className="text-sm text-muted-foreground">
                {security.twoFactorEnabled
                  ? 'Two-factor authentication is enabled'
                  : 'Two-factor authentication is disabled'}
              </p>
            </div>
            <Badge variant={security.twoFactorEnabled ? 'default' : 'secondary'}>
              {security.twoFactorEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
          <Button variant={security.twoFactorEnabled ? 'outline' : 'default'}>
            {security.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
          </Button>
        </CardContent>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Manage your account password</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground">
              Last changed:{' '}
              {new Date(security.lastPasswordChange).toLocaleDateString()}
            </p>
          </div>
          <Button>Change Password</Button>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>
            Devices currently signed in to your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {security.activeSessions.map((session) => (
            <div
              key={session.id}
              className="flex items-start justify-between p-4 border rounded-lg"
            >
              <div className="flex gap-3">
                <Monitor className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">{session.device}</p>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                    <MapPin className="h-3 w-3" />
                    {session.location}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Last active:{' '}
                    {new Date(session.lastActive).toLocaleString()}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                Revoke
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Login History */}
      <Card>
        <CardHeader>
          <CardTitle>Login History</CardTitle>
          <CardDescription>
            Recent login attempts to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {security.loginHistory.map((login, index) => (
              <div
                key={index}
                className="flex items-start justify-between p-3 border rounded-lg"
              >
                <div className="flex gap-3">
                  {login.success ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{login.device}</p>
                      <Badge
                        variant={login.success ? 'default' : 'destructive'}
                        className="text-xs"
                      >
                        {login.success ? 'Success' : 'Failed'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <MapPin className="h-3 w-3" />
                      {login.location}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(login.timestamp).toLocaleString()} • IP:{' '}
                      {login.ipAddress}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
