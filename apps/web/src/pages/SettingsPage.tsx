import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import type { CertificateVisibility, ThemeOption } from '@certaloom/shared';
import { getCertificates, getUserPreferences, upsertUserPreferences } from '@certaloom/services';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Select } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [expiryReminders, setExpiryReminders] = useState(true);
  const [defaultVisibility, setDefaultVisibility] = useState<CertificateVisibility>('private');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    getUserPreferences(supabase, user.id)
      .then((prefs) => {
        if (!prefs) return;
        setTheme(prefs.theme);
        setNotificationsEnabled(prefs.notifications_enabled);
        setExpiryReminders(prefs.expiry_reminders_enabled);
        setDefaultVisibility(prefs.default_visibility);
        setPreferredLanguage(prefs.preferred_language);
      })
      .catch(() => {});
  }, [user, setTheme]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    try {
      await upsertUserPreferences(supabase, user.id, {
        theme,
        notifications_enabled: notificationsEnabled,
        expiry_reminders_enabled: expiryReminders,
        default_visibility: defaultVisibility,
        preferred_language: preferredLanguage,
      });
      setMessage('Preferences saved.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    const certs = await getCertificates(supabase);
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), certificates: certs }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `certaloom-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize your theme, privacy defaults, and data exports.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Appearance & Privacy</CardTitle>
          <CardDescription>Stored securely per user account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select
            label="Theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value as ThemeOption)}
          >
            <option value="system">System default</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>

          <Select
            label="Default certificate visibility"
            value={defaultVisibility}
            onChange={(e) => setDefaultVisibility(e.target.value as CertificateVisibility)}
          >
            <option value="private">Private (only you)</option>
            <option value="public">Public (portfolio-ready)</option>
          </Select>

          <Select
            label="Preferred language"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
          >
            <option value="en">English</option>
          </Select>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Enable account notifications
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={expiryReminders}
                onChange={(e) => setExpiryReminders(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Show expiring certificate reminders
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleSave} loading={saving}>
              Save preferences
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data Export</CardTitle>
          <CardDescription>Download a JSON backup of your certificate metadata.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Includes all certificate records owned by your account.
          </p>
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export JSON
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account Session</CardTitle>
          <CardDescription>Signed in as {user?.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="danger" onClick={() => signOut()}>
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
