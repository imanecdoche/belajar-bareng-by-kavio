using System.Diagnostics;
using System.Drawing;
using System.Net.Http;
using Microsoft.Win32;

namespace BelajarBarengLauncher;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        try
        {
            ApplicationConfiguration.Initialize();
            Application.Run(new LauncherForm());
        }
        catch (Exception error)
        {
            MessageBox.Show(
                error.Message,
                "Belajar Bareng Launcher",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error
            );
        }
    }
}

internal sealed class LauncherForm : Form
{
    private readonly string projectRoot;
    private readonly string serverDir;
    private readonly string appDir;
    private readonly Label backendStatus = new();
    private readonly Label frontendStatus = new();
    private readonly Label summary = new();
    private readonly Button start = new();
    private readonly Button stop = new();
    private readonly CheckBox startOnLogin = new();
    private readonly System.Windows.Forms.Timer timer = new();
    private readonly HttpClient http = new() { Timeout = TimeSpan.FromSeconds(2) };
    private Process? backend;
    private Process? frontend;

    public LauncherForm()
    {
        projectRoot = FindProjectRoot();
        serverDir = Path.Combine(projectRoot, "server");
        appDir = Path.Combine(projectRoot, "app");

        Text = "Belajar Bareng";
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(470, 420);
        MinimumSize = new Size(470, 420);
        BackColor = Color.FromArgb(244, 247, 250);
        Font = new Font("Segoe UI", 10);
        FormClosing += (_, _) => StopServices();

        var title = new Label { Text = "Belajar Bareng", Font = new Font("Segoe UI", 22, FontStyle.Bold), ForeColor = Color.FromArgb(18, 24, 36), AutoSize = true, Location = new Point(28, 24) };
        var subtitle = new Label { Text = "Pengelola server lokal", ForeColor = Color.FromArgb(82, 96, 117), AutoSize = true, Location = new Point(31, 64) };
        summary.Text = "Siap memulai layanan.";
        summary.ForeColor = Color.FromArgb(82, 96, 117);
        summary.AutoSize = true;
        summary.Location = new Point(31, 105);

        ConfigureStatus(backendStatus, "Backend WebSocket  •  4080", 31, 150);
        ConfigureStatus(frontendStatus, "Frontend Vite  •  5174", 31, 204);

        start.Text = "Mulai Layanan";
        start.BackColor = Color.FromArgb(0, 82, 255);
        start.ForeColor = Color.White;
        start.FlatStyle = FlatStyle.Flat;
        start.FlatAppearance.BorderSize = 0;
        start.Size = new Size(170, 44);
        start.Location = new Point(31, 282);
        start.Click += async (_, _) => await StartServices();

        stop.Text = "Hentikan";
        stop.BackColor = Color.White;
        stop.ForeColor = Color.FromArgb(18, 24, 36);
        stop.FlatStyle = FlatStyle.Flat;
        stop.FlatAppearance.BorderColor = Color.FromArgb(218, 225, 235);
        stop.Size = new Size(120, 44);
        stop.Location = new Point(215, 282);
        stop.Click += (_, _) => StopServices();

        var open = new Button { Text = "Buka Beranda", BackColor = Color.White, ForeColor = Color.FromArgb(0, 82, 255), FlatStyle = FlatStyle.Flat, Size = new Size(120, 44), Location = new Point(348, 282) };
        open.FlatAppearance.BorderColor = Color.FromArgb(218, 225, 235);
        open.Click += (_, _) => Process.Start(new ProcessStartInfo("http://localhost:5174/") { UseShellExecute = true });

        startOnLogin.Text = "Mulai otomatis saat Windows login";
        startOnLogin.AutoSize = true;
        startOnLogin.Location = new Point(31, 350);
        startOnLogin.Checked = IsStartOnLogin();
        startOnLogin.CheckedChanged += (_, _) => SetStartOnLogin(startOnLogin.Checked);

        Controls.AddRange([title, subtitle, summary, backendStatus, frontendStatus, start, stop, open, startOnLogin]);
        timer.Interval = 1500;
        timer.Tick += async (_, _) => await RefreshStatus();
        timer.Start();
        Shown += async (_, _) => { await RefreshStatus(); if (startOnLogin.Checked) await StartServices(false); };
    }

    private void ConfigureStatus(Label label, string text, int x, int y)
    {
        label.Text = text + "  •  memeriksa...";
        label.AutoSize = true;
        label.Font = new Font("Segoe UI", 11, FontStyle.Bold);
        label.ForeColor = Color.FromArgb(82, 96, 117);
        label.Location = new Point(x, y);
    }

    private async Task StartServices(bool showErrors = true)
    {
        try
        {
            if (!IsPortListening(4080)) backend = StartProcess(NodeExecutable, "index.js", serverDir);
            if (!IsPortListening(5174)) frontend = StartProcess(NodeExecutable, "node_modules/vite/bin/vite.js --host localhost --port 5174 --strictPort", appDir);
            summary.Text = "Layanan sedang dinyalakan...";
            await Task.Delay(900);
            await RefreshStatus();
        }
        catch (Exception error)
        {
            summary.Text = "Gagal memulai layanan.";
            if (showErrors) MessageBox.Show(error.Message, "Belajar Bareng", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void StopServices()
    {
        StopProcess(frontend);
        StopProcess(backend);
        frontend = null;
        backend = null;
        summary.Text = "Layanan dihentikan.";
    }

    private static void StopProcess(Process? process)
    {
        try { if (process is { HasExited: false }) process.Kill(true); } catch { }
    }

    private static Process StartProcess(string file, string args, string workingDirectory)
    {
        var info = new ProcessStartInfo(file, args)
        {
            WorkingDirectory = workingDirectory,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = false,
            RedirectStandardError = false,
        };
        return Process.Start(info) ?? throw new InvalidOperationException("Tidak dapat menjalankan " + file + ".");
    }

    private static string NodeExecutable =>
        File.Exists(@"C:\Program Files\nodejs\node.exe")
            ? @"C:\Program Files\nodejs\node.exe"
            : "node.exe";

    private async Task RefreshStatus()
    {
        var backendActive = IsPortListening(4080);
        var frontendActive = IsPortListening(5174);
        backendStatus.Text = "Backend WebSocket  •  4080  •  " + (backendActive ? "Aktif" : "Mati");
        frontendStatus.Text = "Frontend Vite  •  5174  •  " + (frontendActive ? "Aktif" : "Mati");
        backendStatus.ForeColor = backendActive ? Color.FromArgb(5, 150, 105) : Color.FromArgb(220, 38, 38);
        frontendStatus.ForeColor = frontendActive ? Color.FromArgb(5, 150, 105) : Color.FromArgb(220, 38, 38);
        start.Enabled = !(backendActive && frontendActive);
        stop.Enabled = backendActive || frontendActive;
        if (backendActive)
        {
            try
            {
                using var response = await http.GetAsync("http://localhost:4080/health");
                summary.Text = response.IsSuccessStatusCode ? "Siap digunakan." : "Backend merespons dengan masalah.";
            }
            catch { summary.Text = "Backend aktif, health check belum merespons."; }
        }
        else summary.Text = "Siap memulai layanan.";
    }

    private static bool IsPortListening(int port)
    {
        try
        {
            using var client = new System.Net.Sockets.TcpClient();
            var task = client.ConnectAsync("127.0.0.1", port);
            task.Wait(250);
            return client.Connected;
        }
        catch { return false; }
    }

    private static bool IsStartOnLogin() => Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run")?.GetValue("BelajarBarengLauncher") is not null;

    private static void SetStartOnLogin(bool enabled)
    {
        using var key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run");
        if (enabled) key.SetValue("BelajarBarengLauncher", "\"" + Application.ExecutablePath + "\"");
        else key.DeleteValue("BelajarBarengLauncher", false);
    }

    private static string FindProjectRoot()
    {
        var configured = Environment.GetEnvironmentVariable("BELAJAR_BARENG_ROOT");
        if (!string.IsNullOrWhiteSpace(configured) && IsProjectRoot(configured)) return configured;
        var current = new DirectoryInfo(AppContext.BaseDirectory);
        while (current is not null)
        {
            if (IsProjectRoot(current.FullName)) return current.FullName;
            current = current.Parent;
        }

        using var picker = new FolderBrowserDialog
        {
            Description = "Pilih folder root proyek Belajar Bareng",
            UseDescriptionForTitle = true,
            ShowNewFolderButton = false,
        };
        if (picker.ShowDialog() == DialogResult.OK && IsProjectRoot(picker.SelectedPath)) {
            return picker.SelectedPath;
        }
        throw new DirectoryNotFoundException("Folder proyek Belajar Bareng tidak ditemukan. Pilih folder yang berisi folder app dan server.");
    }

    private static bool IsProjectRoot(string path) =>
        Directory.Exists(Path.Combine(path, "server")) &&
        File.Exists(Path.Combine(path, "server", "index.js")) &&
        Directory.Exists(Path.Combine(path, "app")) &&
        File.Exists(Path.Combine(path, "app", "package.json"));
}
