# WiFiWatch — Local Network Device Monitor (CustomTkinter Source & Setup)

A dark-mode desktop frontend built with **Python Tkinter** and **CustomTkinter**, designed for a college computer networks project. UI layout and styling are cleanly separated from the network scanning logic.

---

## 1. Installation Instructions

### Prerequisites
- **Python 3.9+** (with standard `tkinter` included; on Ubuntu/Debian run `sudo apt install python3-tk` if needed)

### Install CustomTkinter
```bash
pip install customtkinter>=5.2.2
```

### Project Structure
```text
wifiwatch_app/
├── theme.py            # Color palette, fonts, spacing, and status pill constants
├── scanner.py          # Separated mock network scanner & DeviceRecord model
├── app.py              # CustomTkinter desktop UI (WiFiWatchApp)
└── requirements.txt    # Python dependencies
```

### Run the Application
```bash
cd wifiwatch_app
python app.py
```

> **Tip:** To preview the empty state on launch instead of mock data, change `WiFiWatchApp(start_with_mock_data=False)` in `app.py`, or click **Preview Empty State** at the bottom of the left sidebar.

---

## 2. `theme.py`

```python
"""
theme.py
Reusable color, font, spacing, and shape constants for WiFiWatch.
"""

from typing import Dict, Tuple


class Colors:
    # Core surfaces
    BG_CANVAS = "#0B1220"       # Dark navy background
    BG_SIDEBAR = "#111A2E"      # Sidebar background
    BG_CARD = "#17233B"         # Card background
    BG_ELEVATED = "#1E2D4A"     # Hover / elevated surface
    BORDER_SUBTLE = "#263656"   # Soft hairline border

    # Brand & accent
    ACCENT_CYAN = "#32D6FF"     # Primary action & active indicator
    ACCENT_CYAN_HOVER = "#1EC2EB"
    ACCENT_CYAN_SOFT = "#0F3147"

    # Semantic status colors
    SUCCESS_GREEN = "#35D07F"
    SUCCESS_SOFT = "#103229"
    WARNING_AMBER = "#F7B84B"
    WARNING_SOFT = "#332818"
    DANGER_RED = "#FF5C70"
    DANGER_SOFT = "#351A28"

    # Typography colors
    TEXT_MAIN = "#F4F7FB"
    TEXT_SECONDARY = "#98A7BD"
    TEXT_ON_ACCENT = "#0B1220"


class Fonts:
    FAMILY_SANS = "Segoe UI"
    FAMILY_MONO = "Consolas"

    APP_TITLE: Tuple[str, int, str] = (FAMILY_SANS, 18, "bold")
    PAGE_TITLE: Tuple[str, int, str] = (FAMILY_SANS, 24, "bold")
    SECTION_TITLE: Tuple[str, int, str] = (FAMILY_SANS, 16, "bold")
    CARD_LABEL: Tuple[str, int, str] = (FAMILY_SANS, 12, "bold")
    CARD_VALUE: Tuple[str, int, str] = (FAMILY_SANS, 28, "bold")
    CARD_VALUE_SM: Tuple[str, int, str] = (FAMILY_SANS, 20, "bold")
    BODY: Tuple[str, int, str] = (FAMILY_SANS, 13, "normal")
    BODY_BOLD: Tuple[str, int, str] = (FAMILY_SANS, 13, "bold")
    SMALL: Tuple[str, int, str] = (FAMILY_SANS, 11, "normal")
    SMALL_BOLD: Tuple[str, int, str] = (FAMILY_SANS, 11, "bold")
    MONO: Tuple[str, int, str] = (FAMILY_MONO, 12, "normal")


class Layout:
    SIDEBAR_WIDTH = 236
    CORNER_RADIUS_CARD = 12
    CORNER_RADIUS_CONTROL = 8
    CORNER_RADIUS_PILL = 999
    PAD_OUTER = 24
    PAD_CARD = 18
    PAD_ROW_Y = 10


# Status pill styling lookup
STATUS_STYLES: Dict[str, Dict[str, str]] = {
    "Online": {
        "fg": Colors.SUCCESS_SOFT,
        "text": Colors.SUCCESS_GREEN,
        "dot": Colors.SUCCESS_GREEN,
    },
    "New": {
        "fg": Colors.WARNING_SOFT,
        "text": Colors.WARNING_AMBER,
        "dot": Colors.WARNING_AMBER,
    },
    "Offline": {
        "fg": Colors.DANGER_SOFT,
        "text": Colors.DANGER_RED,
        "dot": Colors.DANGER_RED,
    },
}

# Unicode / geometric icons for Tkinter labels (font-independent fallback)
ICONS: Dict[str, str] = {
    "shield": "🛡",
    "wifi": "📶",
    "refresh": "⟳",
    "search": "🔍",
    "dashboard": "◫",
    "devices": "🖧",
    "history": "◷",
    "settings": "⚙",
    "laptop": "💻",
    "phone": "📱",
    "smart_tv": "🖥",
    "router": "📡",
    "unknown": "❓",
    "menu": "⋯",
}
```

---

## 3. `scanner.py`

```python
"""
scanner.py
Separated network scanning logic and mock device data for WiFiWatch.
Replace `NetworkScannerService.scan_network()` with real ARP/scapy/nmap
discovery when integrating live local-network scanning.
"""

from dataclasses import dataclass
from datetime import datetime
import time
from typing import Callable, Dict, List, Optional


@dataclass
class DeviceRecord:
    device_id: int
    name: str
    ip_address: str
    mac_address: str
    device_type: str  # "Laptop", "Phone", "Smart TV", "Router", "Unknown"
    status: str       # "Online", "Offline", "New"
    last_seen: str


MOCK_DEVICES: List[DeviceRecord] = [
    DeviceRecord(1, "Campus-Gateway-AX6000", "192.168.1.1", "A4:2B:8C:10:44:01", "Router", "Online", "Just now"),
    DeviceRecord(2, "Lab-Workstation-01", "192.168.1.14", "3C:22:FB:91:04:A2", "Laptop", "Online", "Just now"),
    DeviceRecord(3, "Pixel-8-Pro-Student", "192.168.1.27", "DC:A6:32:7E:19:8B", "Phone", "Online", "1 min ago"),
    DeviceRecord(4, "Unknown-ESP32-Node", "192.168.1.42", "24:6F:28:B1:5C:90", "Unknown", "New", "Just now"),
    DeviceRecord(5, "LectureHall-SmartTV", "192.168.1.58", "78:28:CA:09:3F:11", "Smart TV", "Online", "2 min ago"),
    DeviceRecord(6, "ThinkPad-T14-Ubuntu", "192.168.1.63", "00:1A:2B:3C:4D:5E", "Laptop", "Offline", "18 min ago"),
    DeviceRecord(7, "iPhone-15-Lab", "192.168.1.79", "F0:18:98:4A:22:C4", "Phone", "Offline", "42 min ago"),
]

# Baseline allowlist of known/trusted MAC addresses
DEFAULT_TRUSTED_MACS = {
    "A4:2B:8C:10:44:01",
    "3C:22:FB:91:04:A2",
    "DC:A6:32:7E:19:8B",
    "78:28:CA:09:3F:11",
    "00:1A:2B:3C:4D:5E",
    "F0:18:98:4A:22:C4",
}


class NetworkScannerService:
    """Handles authorized local network discovery (mocked for frontend preview)."""

    def __init__(self, network_name: str = "CampusLab-5G", subnet: str = "192.168.1.0/24") -> None:
        self.network_name = network_name
        self.subnet = subnet
        self.last_scan_time: Optional[str] = None
        self.trusted_macs = set(DEFAULT_TRUSTED_MACS)
        self._next_id = 100

    def get_initial_mock_devices(self) -> List[DeviceRecord]:
        """Return a copy of mock devices for immediate frontend preview."""
        self.last_scan_time = datetime.now().strftime("%H:%M:%S")
        return [DeviceRecord(**vars(d)) for d in MOCK_DEVICES]

    def scan_network(
        self,
        progress_callback: Optional[Callable[[float], None]] = None,
    ) -> List[DeviceRecord]:
        """
        Simulate an authorized local subnet scan with progress updates.
        Intended to be called from a background worker thread.
        """
        steps = 10
        for step in range(1, steps + 1):
            time.sleep(0.14)
            if progress_callback:
                progress_callback(step / steps)

        self.last_scan_time = datetime.now().strftime("%H:%M:%S")
        return [DeviceRecord(**vars(d)) for d in MOCK_DEVICES]

    def detect_unknown_devices(self, devices: List[DeviceRecord]) -> List[DeviceRecord]:
        """Return devices whose MAC address is not in the trusted allowlist."""
        return [
            d for d in devices
            if d.mac_address not in self.trusted_macs and d.status != "Offline"
        ]

    def trust_device(self, mac_address: str) -> None:
        """Add a device MAC address to the trusted allowlist."""
        self.trusted_macs.add(mac_address)

    def create_simulated_unknown_device(self) -> DeviceRecord:
        """Create a mock unknown device joining the network for alert testing."""
        self._next_id += 1
        octet = 110 + (self._next_id % 120)
        mac_tail = f"{(self._next_id % 89) + 10:02d}"
        return DeviceRecord(
            device_id=self._next_id,
            name=f"Unknown-Device-{octet}",
            ip_address=f"192.168.1.{octet}",
            mac_address=f"9A:4E:11:7C:2B:{mac_tail}",
            device_type="Unknown",
            status="New",
            last_seen="Just now",
        )


def filter_devices(
    devices: List[DeviceRecord],
    query: str = "",
    status_filter: str = "All",
) -> List[DeviceRecord]:
    """Filter devices by search query (IP, MAC, or name) and status."""
    q = query.strip().lower()
    results: List[DeviceRecord] = []
    for device in devices:
        if status_filter != "All" and device.status != status_filter:
            continue
        if q and not (
            q in device.name.lower()
            or q in device.ip_address.lower()
            or q in device.mac_address.lower()
        ):
            continue
        results.append(device)
    return results


def compute_summary(devices: List[DeviceRecord], last_scan_time: Optional[str]) -> Dict[str, str]:
    """Compute summary metrics for the dashboard KPI cards."""
    total = len(devices)
    online = sum(1 for d in devices if d.status == "Online")
    new_count = sum(1 for d in devices if d.status == "New")
    return {
        "total": str(total),
        "online": str(online),
        "new": str(new_count),
        "last_scan": last_scan_time if last_scan_time else "—",
    }
```

---

## 4. `app.py`

```python
"""
app.py
WiFiWatch - Local Network Device Monitor
Modern dark-mode desktop frontend built with Python Tkinter + CustomTkinter.
Includes Unknown Device Alert Banner and Alert Popup Dialog.
"""

import threading
import tkinter as tk
from typing import Callable, Dict, List, Optional
import customtkinter as ctk

from scanner import (
    DeviceRecord,
    NetworkScannerService,
    compute_summary,
    filter_devices,
)
from theme import Colors, Fonts, ICONS, Layout, STATUS_STYLES


APP_VERSION = "v1.0.0"

DEVICE_TYPE_ICONS: Dict[str, str] = {
    "Laptop": ICONS["laptop"],
    "Phone": ICONS["phone"],
    "Smart TV": ICONS["smart_tv"],
    "Router": ICONS["router"],
    "Unknown": ICONS["unknown"],
}


class UnknownDeviceAlertDialog(ctk.CTkToplevel):
    """Modal alert popup shown when an unrecognized device connects to the network."""

    def __init__(
        self,
        master: ctk.CTk,
        device: DeviceRecord,
        network_name: str,
        on_trust: Callable[[DeviceRecord], None],
    ) -> None:
        super().__init__(master)
        self.device = device
        self.on_trust = on_trust

        self.title("WiFiWatch Security Alert")
        self.geometry("460x310")
        self.resizable(False, False)
        self.configure(fg_color=Colors.BG_CANVAS)
        self.transient(master)
        self.grab_set()

        container = ctk.CTkFrame(
            self,
            corner_radius=Layout.CORNER_RADIUS_CARD,
            fg_color=Colors.BG_CARD,
            border_width=1,
            border_color=Colors.DANGER_RED,
        )
        container.pack(fill="both", expand=True, padx=18, pady=18)

        # Header
        header = ctk.CTkFrame(container, fg_color="transparent")
        header.pack(fill="x", padx=18, pady=(18, 10))

        badge = ctk.CTkFrame(
            header,
            width=38,
            height=38,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.DANGER_SOFT,
        )
        badge.pack(side="left")
        badge.pack_propagate(False)
        ctk.CTkLabel(
            badge,
            text="⚠",
            font=(Fonts.FAMILY_SANS, 18, "bold"),
            text_color=Colors.DANGER_RED,
        ).place(relx=0.5, rely=0.5, anchor="center")

        title_box = ctk.CTkFrame(header, fg_color="transparent")
        title_box.pack(side="left", padx=(12, 0))

        ctk.CTkLabel(
            title_box,
            text="Unknown Device Connected",
            font=Fonts.SECTION_TITLE,
            text_color=Colors.DANGER_RED,
        ).pack(anchor="w")

        ctk.CTkLabel(
            title_box,
            text=f"Detected on {network_name}",
            font=Fonts.SMALL,
            text_color=Colors.TEXT_SECONDARY,
        ).pack(anchor="w")

        # Device Details Box
        details = ctk.CTkFrame(
            container,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_SIDEBAR,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        details.pack(fill="x", padx=18, pady=(4, 16))

        rows = [
            ("Device Name:", device.name),
            ("IP Address:", device.ip_address),
            ("MAC Address:", device.mac_address),
            ("Device Type:", device.device_type),
        ]
        for label, value in rows:
            row = ctk.CTkFrame(details, fg_color="transparent")
            row.pack(fill="x", padx=12, pady=4)
            ctk.CTkLabel(
                row,
                text=label,
                font=Fonts.SMALL_BOLD,
                text_color=Colors.TEXT_SECONDARY,
            ).pack(side="left")
            ctk.CTkLabel(
                row,
                text=value,
                font=Fonts.MONO,
                text_color=Colors.TEXT_MAIN,
            ).pack(side="right")

        # Actions
        actions = ctk.CTkFrame(container, fg_color="transparent")
        actions.pack(fill="x", padx=18, pady=(0, 16))

        ctk.CTkButton(
            actions,
            text="Dismiss",
            width=100,
            height=36,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_ELEVATED,
            hover_color=Colors.BORDER_SUBTLE,
            text_color=Colors.TEXT_MAIN,
            font=Fonts.BODY_BOLD,
            command=self.destroy,
        ).pack(side="right", padx=(8, 0))

        ctk.CTkButton(
            actions,
            text="Trust Device",
            width=130,
            height=36,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.SUCCESS_GREEN,
            hover_color="#2AB86E",
            text_color=Colors.TEXT_ON_ACCENT,
            font=Fonts.BODY_BOLD,
            command=self._handle_trust,
        ).pack(side="right")

    def _handle_trust(self) -> None:
        self.on_trust(self.device)
        self.destroy()


class WiFiWatchApp(ctk.CTk):
    """Main desktop application window for WiFiWatch."""

    def __init__(self, start_with_mock_data: bool = True) -> None:
        super().__init__()

        ctk.set_appearance_mode("dark")
        self.title("WiFiWatch — Local Network Device Monitor")
        self.geometry("1280x840")
        self.minsize(980, 660)
        self.configure(fg_color=Colors.BG_CANVAS)

        # State & separated scanner service
        self.scanner = NetworkScannerService(
            network_name="CampusLab-5G",
            subnet="192.168.1.0/24",
        )
        self.devices: List[DeviceRecord] = (
            self.scanner.get_initial_mock_devices() if start_with_mock_data else []
        )
        self.is_scanning: bool = False
        self.alert_dismissed: bool = False
        self.active_nav: str = "Dashboard"
        self.nav_buttons: Dict[str, ctk.CTkButton] = {}
        self.summary_value_labels: Dict[str, ctk.CTkLabel] = {}
        self._scan_dot_step: int = 0
        self._active_alert_dialog: Optional[UnknownDeviceAlertDialog] = None

        # Configure responsive root grid: Sidebar (col 0) + Main Content (col 1)
        self.grid_columnconfigure(0, weight=0)
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        self._build_sidebar()
        self._build_main_area()
        self._refresh_dashboard()

    # ------------------------------------------------------------------
    # Sidebar
    # ------------------------------------------------------------------
    def _build_sidebar(self) -> None:
        sidebar = ctk.CTkFrame(
            self,
            width=Layout.SIDEBAR_WIDTH,
            corner_radius=0,
            fg_color=Colors.BG_SIDEBAR,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        sidebar.grid(row=0, column=0, sticky="nsew")
        sidebar.grid_propagate(False)
        sidebar.grid_rowconfigure(2, weight=1)

        # Brand Header
        brand_frame = ctk.CTkFrame(sidebar, fg_color="transparent")
        brand_frame.grid(row=0, column=0, padx=20, pady=(24, 28), sticky="ew")

        logo_badge = ctk.CTkFrame(
            brand_frame,
            width=40,
            height=40,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.ACCENT_CYAN_SOFT,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        logo_badge.pack(side="left")
        logo_badge.pack_propagate(False)

        ctk.CTkLabel(
            logo_badge,
            text=ICONS["shield"],
            font=(Fonts.FAMILY_SANS, 18),
            text_color=Colors.ACCENT_CYAN,
        ).place(relx=0.5, rely=0.5, anchor="center")

        brand_text = ctk.CTkFrame(brand_frame, fg_color="transparent")
        brand_text.pack(side="left", padx=(12, 0))

        ctk.CTkLabel(
            brand_text,
            text="WiFiWatch",
            font=Fonts.APP_TITLE,
            text_color=Colors.TEXT_MAIN,
        ).pack(anchor="w")

        ctk.CTkLabel(
            brand_text,
            text="Local Network Monitor",
            font=Fonts.SMALL,
            text_color=Colors.TEXT_SECONDARY,
        ).pack(anchor="w")

        # Navigation Items
        nav_frame = ctk.CTkFrame(sidebar, fg_color="transparent")
        nav_frame.grid(row=1, column=0, padx=14, sticky="ew")

        nav_items = [
            ("Dashboard", ICONS["dashboard"]),
            ("Devices", ICONS["devices"]),
            ("Scan History", ICONS["history"]),
            ("Settings", ICONS["settings"]),
        ]

        for label, icon in nav_items:
            btn = ctk.CTkButton(
                nav_frame,
                text=f"  {icon}   {label}",
                anchor="w",
                height=40,
                corner_radius=Layout.CORNER_RADIUS_CONTROL,
                font=Fonts.BODY_BOLD,
                command=lambda name=label: self._on_nav_select(name),
            )
            btn.pack(fill="x", pady=3)
            self.nav_buttons[label] = btn

        self._update_nav_styles()

        # Bottom Authorized Network Notice + Test Controls
        bottom_frame = ctk.CTkFrame(sidebar, fg_color="transparent")
        bottom_frame.grid(row=3, column=0, padx=16, pady=(12, 20), sticky="ew")

        auth_card = ctk.CTkFrame(
            bottom_frame,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_CARD,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        auth_card.pack(fill="x", pady=(0, 8))

        ctk.CTkLabel(
            auth_card,
            text=f"{ICONS['shield']}  Authorized Network Only",
            font=Fonts.SMALL_BOLD,
            text_color=Colors.TEXT_MAIN,
            padx=12,
            pady=10,
        ).pack(anchor="w")

        self.simulate_unknown_btn = ctk.CTkButton(
            bottom_frame,
            text="⚠  Simulate Unknown Join",
            height=32,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.DANGER_SOFT,
            hover_color="#4B2235",
            text_color=Colors.DANGER_RED,
            font=Fonts.SMALL_BOLD,
            command=self.simulate_unknown_join,
        )
        self.simulate_unknown_btn.pack(fill="x", pady=(0, 6))

        self.preview_empty_btn = ctk.CTkButton(
            bottom_frame,
            text="Preview Empty State",
            height=30,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color="transparent",
            hover_color=Colors.BG_CARD,
            text_color=Colors.TEXT_SECONDARY,
            font=Fonts.SMALL,
            command=self._toggle_empty_preview,
        )
        self.preview_empty_btn.pack(fill="x")

    def _update_nav_styles(self) -> None:
        for name, btn in self.nav_buttons.items():
            if name == self.active_nav:
                btn.configure(
                    fg_color=Colors.ACCENT_CYAN_SOFT,
                    hover_color=Colors.ACCENT_CYAN_SOFT,
                    text_color=Colors.ACCENT_CYAN,
                )
            else:
                btn.configure(
                    fg_color="transparent",
                    hover_color=Colors.BG_CARD,
                    text_color=Colors.TEXT_SECONDARY,
                )

    def _on_nav_select(self, name: str) -> None:
        self.active_nav = name
        self._update_nav_styles()

    # ------------------------------------------------------------------
    # Main Area (Header, Summary Cards, Alerts, Scanning, Devices, Footer)
    # ------------------------------------------------------------------
    def _build_main_area(self) -> None:
        main_container = ctk.CTkFrame(self, fg_color=Colors.BG_CANVAS, corner_radius=0)
        main_container.grid(row=0, column=1, sticky="nsew")
        main_container.grid_columnconfigure(0, weight=1)
        main_container.grid_rowconfigure(4, weight=1)

        # 1. Top Header
        header = ctk.CTkFrame(main_container, fg_color="transparent")
        header.grid(
            row=0,
            column=0,
            padx=Layout.PAD_OUTER,
            pady=(Layout.PAD_OUTER, 16),
            sticky="ew",
        )
        header.grid_columnconfigure(0, weight=1)

        title_col = ctk.CTkFrame(header, fg_color="transparent")
        title_col.grid(row=0, column=0, sticky="w")

        ctk.CTkLabel(
            title_col,
            text="Network Dashboard",
            font=Fonts.PAGE_TITLE,
            text_color=Colors.TEXT_MAIN,
        ).pack(anchor="w")

        ctk.CTkLabel(
            title_col,
            text="Monitor devices connected to your local Wi-Fi network.",
            font=Fonts.BODY,
            text_color=Colors.TEXT_SECONDARY,
        ).pack(anchor="w", pady=(2, 0))

        actions_col = ctk.CTkFrame(header, fg_color="transparent")
        actions_col.grid(row=0, column=1, sticky="e")

        # Network name + green Connected badge
        net_pill = ctk.CTkFrame(
            actions_col,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_CARD,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        net_pill.pack(side="left", padx=(0, 12))

        ctk.CTkLabel(
            net_pill,
            text=f"{ICONS['wifi']}  {self.scanner.network_name}",
            font=Fonts.BODY_BOLD,
            text_color=Colors.TEXT_MAIN,
        ).pack(side="left", padx=(12, 8), pady=8)

        connected_badge = ctk.CTkFrame(
            net_pill,
            corner_radius=Layout.CORNER_RADIUS_PILL,
            fg_color=Colors.SUCCESS_SOFT,
        )
        connected_badge.pack(side="left", padx=(0, 10), pady=6)

        ctk.CTkLabel(
            connected_badge,
            text="● Connected",
            font=Fonts.SMALL_BOLD,
            text_color=Colors.SUCCESS_GREEN,
            padx=10,
            pady=3,
        ).pack()

        # Scan Network button
        self.scan_button = ctk.CTkButton(
            actions_col,
            text=f"{ICONS['refresh']}  Scan Network",
            height=40,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.ACCENT_CYAN,
            hover_color=Colors.ACCENT_CYAN_HOVER,
            text_color=Colors.TEXT_ON_ACCENT,
            font=Fonts.BODY_BOLD,
            command=self.start_scan,
        )
        self.scan_button.pack(side="left")

        # 2. Summary Cards
        summary_frame = ctk.CTkFrame(main_container, fg_color="transparent")
        summary_frame.grid(
            row=1,
            column=0,
            padx=Layout.PAD_OUTER,
            pady=(0, 14),
            sticky="ew",
        )
        for col_idx in range(4):
            summary_frame.grid_columnconfigure(col_idx, weight=1, uniform="kpi")

        cards_spec = [
            ("total", "Total Devices", ICONS["devices"], Colors.ACCENT_CYAN, Colors.ACCENT_CYAN_SOFT, f"Subnet {self.scanner.subnet}"),
            ("online", "Online Devices", ICONS["wifi"], Colors.SUCCESS_GREEN, Colors.SUCCESS_SOFT, "Active ARP responses"),
            ("new", "New Devices", ICONS["shield"], Colors.WARNING_AMBER, Colors.WARNING_SOFT, "Detected in latest scan"),
            ("last_scan", "Last Scan Time", ICONS["history"], Colors.ACCENT_CYAN, Colors.ACCENT_CYAN_SOFT, "Authorized local scan"),
        ]

        for idx, (key, title, icon, accent, soft_bg, subtitle) in enumerate(cards_spec):
            card = ctk.CTkFrame(
                summary_frame,
                corner_radius=Layout.CORNER_RADIUS_CARD,
                fg_color=Colors.BG_CARD,
                border_width=1,
                border_color=Colors.BORDER_SUBTLE,
            )
            pad_right = 0 if idx == 3 else 12
            card.grid(row=0, column=idx, padx=(0, pad_right), sticky="nsew")

            top_row = ctk.CTkFrame(card, fg_color="transparent")
            top_row.pack(fill="x", padx=Layout.PAD_CARD, pady=(Layout.PAD_CARD, 8))

            ctk.CTkLabel(
                top_row,
                text=title.upper(),
                font=Fonts.CARD_LABEL,
                text_color=Colors.TEXT_SECONDARY,
            ).pack(side="left")

            icon_box = ctk.CTkFrame(
                top_row,
                width=32,
                height=32,
                corner_radius=Layout.CORNER_RADIUS_CONTROL,
                fg_color=soft_bg,
            )
            icon_box.pack(side="right")
            icon_box.pack_propagate(False)
            ctk.CTkLabel(
                icon_box,
                text=icon,
                font=(Fonts.FAMILY_SANS, 14),
                text_color=accent,
            ).place(relx=0.5, rely=0.5, anchor="center")

            val_font = Fonts.CARD_VALUE_SM if key == "last_scan" else Fonts.CARD_VALUE
            val_color = accent if key in ("online", "new") else Colors.TEXT_MAIN
            val_lbl = ctk.CTkLabel(
                card,
                text="0",
                font=val_font,
                text_color=val_color,
            )
            val_lbl.pack(anchor="w", padx=Layout.PAD_CARD)
            self.summary_value_labels[key] = val_lbl

            ctk.CTkLabel(
                card,
                text=subtitle,
                font=Fonts.SMALL,
                text_color=Colors.TEXT_SECONDARY,
            ).pack(anchor="w", padx=Layout.PAD_CARD, pady=(2, Layout.PAD_CARD))

        # 2b. Unknown Device Alert Banner
        self.alert_banner = ctk.CTkFrame(
            main_container,
            corner_radius=Layout.CORNER_RADIUS_CARD,
            fg_color=Colors.DANGER_SOFT,
            border_width=1,
            border_color=Colors.DANGER_RED,
        )
        self.alert_banner.grid(
            row=2,
            column=0,
            padx=Layout.PAD_OUTER,
            pady=(0, 14),
            sticky="ew",
        )
        self.alert_banner.grid_columnconfigure(0, weight=1)
        self.alert_banner.grid_remove()

        alert_left = ctk.CTkFrame(self.alert_banner, fg_color="transparent")
        alert_left.grid(row=0, column=0, padx=16, pady=12, sticky="w")

        ctk.CTkLabel(
            alert_left,
            text="⚠  Unknown Device Connected to Network",
            font=Fonts.BODY_BOLD,
            text_color=Colors.DANGER_RED,
        ).pack(anchor="w")

        self.alert_detail_label = ctk.CTkLabel(
            alert_left,
            text="",
            font=Fonts.SMALL,
            text_color=Colors.TEXT_MAIN,
        )
        self.alert_detail_label.pack(anchor="w", pady=(2, 0))

        alert_actions = ctk.CTkFrame(self.alert_banner, fg_color="transparent")
        alert_actions.grid(row=0, column=1, padx=16, pady=12, sticky="e")

        ctk.CTkButton(
            alert_actions,
            text="Trust Device",
            width=110,
            height=32,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.SUCCESS_GREEN,
            hover_color="#2AB86E",
            text_color=Colors.TEXT_ON_ACCENT,
            font=Fonts.SMALL_BOLD,
            command=self._trust_banner_device,
        ).pack(side="left", padx=(0, 8))

        ctk.CTkButton(
            alert_actions,
            text="Dismiss",
            width=84,
            height=32,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_CARD,
            hover_color=Colors.BG_ELEVATED,
            text_color=Colors.TEXT_SECONDARY,
            font=Fonts.SMALL_BOLD,
            command=self._dismiss_alert_banner,
        ).pack(side="left")

        # 3. Scanning / Loading Banner (hidden when idle)
        self.scanning_banner = ctk.CTkFrame(
            main_container,
            corner_radius=Layout.CORNER_RADIUS_CARD,
            fg_color=Colors.BG_CARD,
            border_width=1,
            border_color=Colors.ACCENT_CYAN,
        )
        self.scanning_banner.grid(
            row=3,
            column=0,
            padx=Layout.PAD_OUTER,
            pady=(0, 14),
            sticky="ew",
        )
        self.scanning_banner.grid_remove()

        scan_top = ctk.CTkFrame(self.scanning_banner, fg_color="transparent")
        scan_top.pack(fill="x", padx=Layout.PAD_CARD, pady=(14, 8))

        self.scanning_status_label = ctk.CTkLabel(
            scan_top,
            text=f"{ICONS['refresh']}  Scanning your authorized local network…",
            font=Fonts.BODY_BOLD,
            text_color=Colors.TEXT_MAIN,
        )
        self.scanning_status_label.pack(side="left")

        self.scanning_pct_label = ctk.CTkLabel(
            scan_top,
            text="0%",
            font=Fonts.MONO,
            text_color=Colors.ACCENT_CYAN,
        )
        self.scanning_pct_label.pack(side="right")

        self.scan_progress = ctk.CTkProgressBar(
            self.scanning_banner,
            height=8,
            corner_radius=4,
            fg_color=Colors.BG_SIDEBAR,
            progress_color=Colors.ACCENT_CYAN,
        )
        self.scan_progress.pack(fill="x", padx=Layout.PAD_CARD, pady=(0, 14))
        self.scan_progress.set(0)

        # 4. Main Connected Devices Card
        devices_card = ctk.CTkFrame(
            main_container,
            corner_radius=Layout.CORNER_RADIUS_CARD,
            fg_color=Colors.BG_CARD,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        devices_card.grid(
            row=4,
            column=0,
            padx=Layout.PAD_OUTER,
            pady=(0, 12),
            sticky="nsew",
        )
        devices_card.grid_columnconfigure(0, weight=1)
        devices_card.grid_rowconfigure(1, weight=1)

        # Toolbar
        toolbar = ctk.CTkFrame(devices_card, fg_color="transparent")
        toolbar.grid(row=0, column=0, padx=Layout.PAD_CARD, pady=(16, 12), sticky="ew")
        toolbar.grid_columnconfigure(0, weight=1)

        left_tb = ctk.CTkFrame(toolbar, fg_color="transparent")
        left_tb.grid(row=0, column=0, sticky="w")

        ctk.CTkLabel(
            left_tb,
            text="Connected Devices",
            font=Fonts.SECTION_TITLE,
            text_color=Colors.TEXT_MAIN,
        ).pack(side="left")

        self.count_pill = ctk.CTkLabel(
            left_tb,
            text="0",
            font=Fonts.MONO,
            text_color=Colors.TEXT_SECONDARY,
            fg_color=Colors.BG_SIDEBAR,
            corner_radius=Layout.CORNER_RADIUS_PILL,
            padx=10,
            pady=2,
        )
        self.count_pill.pack(side="left", padx=(10, 0))

        right_tb = ctk.CTkFrame(toolbar, fg_color="transparent")
        right_tb.grid(row=0, column=1, sticky="e")

        self.search_var = tk.StringVar()
        self.search_var.trace_add("write", lambda *_: self._render_device_rows())

        self.search_entry = ctk.CTkEntry(
            right_tb,
            width=260,
            height=36,
            textvariable=self.search_var,
            placeholder_text=f"{ICONS['search']}  Search IP, MAC, or device name...",
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_SIDEBAR,
            border_color=Colors.BORDER_SUBTLE,
            text_color=Colors.TEXT_MAIN,
            placeholder_text_color=Colors.TEXT_SECONDARY,
            font=Fonts.BODY,
        )
        self.search_entry.pack(side="left", padx=(0, 10))

        self.filter_var = tk.StringVar(value="All")
        self.filter_dropdown = ctk.CTkOptionMenu(
            right_tb,
            width=130,
            height=36,
            values=["All", "Online", "Offline", "New"],
            variable=self.filter_var,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_SIDEBAR,
            button_color=Colors.BG_ELEVATED,
            button_hover_color=Colors.BORDER_SUBTLE,
            dropdown_fg_color=Colors.BG_ELEVATED,
            dropdown_hover_color=Colors.BG_CARD,
            text_color=Colors.TEXT_MAIN,
            font=Fonts.BODY_BOLD,
            command=lambda _: self._render_device_rows(),
        )
        self.filter_dropdown.pack(side="left")

        # Table Container + Empty State Container
        self.table_container = ctk.CTkFrame(devices_card, fg_color="transparent")
        self.table_container.grid(row=1, column=0, sticky="nsew", padx=Layout.PAD_CARD, pady=(0, 14))
        self.table_container.grid_columnconfigure(0, weight=1)
        self.table_container.grid_rowconfigure(1, weight=1)

        self._build_table_header()

        self.table_scroll = ctk.CTkScrollableFrame(
            self.table_container,
            fg_color="transparent",
            scrollbar_button_color=Colors.BG_ELEVATED,
            scrollbar_button_hover_color=Colors.BORDER_SUBTLE,
        )
        self.table_scroll.grid(row=1, column=0, sticky="nsew")
        self._configure_table_columns(self.table_scroll)

        # Empty State
        self.empty_state_frame = ctk.CTkFrame(devices_card, fg_color="transparent")
        self.empty_state_frame.grid(row=1, column=0, sticky="nsew", padx=Layout.PAD_CARD, pady=24)
        self.empty_state_frame.grid_remove()

        empty_inner = ctk.CTkFrame(self.empty_state_frame, fg_color="transparent")
        empty_inner.place(relx=0.5, rely=0.5, anchor="center")

        empty_icon_bg = ctk.CTkFrame(
            empty_inner,
            width=64,
            height=64,
            corner_radius=32,
            fg_color=Colors.ACCENT_CYAN_SOFT,
        )
        empty_icon_bg.pack(pady=(0, 12))
        empty_icon_bg.pack_propagate(False)

        ctk.CTkLabel(
            empty_icon_bg,
            text=ICONS["wifi"],
            font=(Fonts.FAMILY_SANS, 28),
            text_color=Colors.ACCENT_CYAN,
        ).place(relx=0.5, rely=0.5, anchor="center")

        ctk.CTkLabel(
            empty_inner,
            text="No devices scanned yet. Start a network scan to discover devices.",
            font=Fonts.BODY_BOLD,
            text_color=Colors.TEXT_SECONDARY,
        ).pack(pady=(0, 14))

        ctk.CTkButton(
            empty_inner,
            text=f"{ICONS['refresh']}  Scan Network",
            height=38,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.ACCENT_CYAN,
            hover_color=Colors.ACCENT_CYAN_HOVER,
            text_color=Colors.TEXT_ON_ACCENT,
            font=Fonts.BODY_BOLD,
            command=self.start_scan,
        ).pack()

        # 5. Footer
        footer = ctk.CTkFrame(
            main_container,
            height=40,
            corner_radius=0,
            fg_color=Colors.BG_SIDEBAR,
            border_width=1,
            border_color=Colors.BORDER_SUBTLE,
        )
        footer.grid(row=5, column=0, sticky="ew")
        footer.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(
            footer,
            text="WiFiWatch monitors only authorized local networks.",
            font=Fonts.SMALL,
            text_color=Colors.TEXT_SECONDARY,
        ).grid(row=0, column=0, padx=Layout.PAD_OUTER, pady=10, sticky="w")

        ctk.CTkLabel(
            footer,
            text=f"WiFiWatch {APP_VERSION}",
            font=Fonts.MONO,
            text_color=Colors.TEXT_SECONDARY,
        ).grid(row=0, column=1, padx=Layout.PAD_OUTER, pady=10, sticky="e")

    def _configure_table_columns(self, frame: ctk.CTkBaseClass) -> None:
        weights = [3, 2, 2, 2, 2, 2, 1]
        for idx, weight in enumerate(weights):
            frame.grid_columnconfigure(idx, weight=weight, uniform="table_col")

    def _build_table_header(self) -> None:
        header_bar = ctk.CTkFrame(
            self.table_container,
            corner_radius=Layout.CORNER_RADIUS_CONTROL,
            fg_color=Colors.BG_SIDEBAR,
            height=38,
        )
        header_bar.grid(row=0, column=0, sticky="ew", pady=(0, 4))
        self._configure_table_columns(header_bar)

        columns = [
            "Device Name",
            "IP Address",
            "MAC Address",
            "Device Type",
            "Status",
            "Last Seen",
            "Actions",
        ]
        for idx, title in enumerate(columns):
            sticky = "e" if idx == len(columns) - 1 else "w"
            ctk.CTkLabel(
                header_bar,
                text=title.upper(),
                font=Fonts.SMALL_BOLD,
                text_color=Colors.TEXT_SECONDARY,
            ).grid(row=0, column=idx, padx=12, pady=8, sticky=sticky)

    # ------------------------------------------------------------------
    # Unknown Device Alerts
    # ------------------------------------------------------------------
    def _update_alert_banner(self) -> None:
        unknowns = self.scanner.detect_unknown_devices(self.devices)
        if not unknowns or self.alert_dismissed:
            self.alert_banner.grid_remove()
            return
        first = unknowns[0]
        self.alert_detail_label.configure(
            text=f"Unrecognized device {first.name} ({first.ip_address} · {first.mac_address}) joined {self.scanner.network_name}."
        )
        self.alert_banner.grid()

    def _show_unknown_alert_popup(self, device: DeviceRecord) -> None:
        if self._active_alert_dialog and self._active_alert_dialog.winfo_exists():
            self._active_alert_dialog.destroy()
        self.bell()
        self._active_alert_dialog = UnknownDeviceAlertDialog(
            master=self,
            device=device,
            network_name=self.scanner.network_name,
            on_trust=self._trust_device_record,
        )

    def _trust_banner_device(self) -> None:
        unknowns = self.scanner.detect_unknown_devices(self.devices)
        if unknowns:
            self._trust_device_record(unknowns[0])

    def _trust_device_record(self, device: DeviceRecord) -> None:
        self.scanner.trust_device(device.mac_address)
        for d in self.devices:
            if d.device_id == device.device_id or d.mac_address == device.mac_address:
                d.status = "Online"
                d.last_seen = "Just now"
        self._refresh_dashboard()

    def _dismiss_alert_banner(self) -> None:
        self.alert_dismissed = True
        self.alert_banner.grid_remove()

    def simulate_unknown_join(self) -> None:
        """Simulate an unknown device connecting and trigger both banner and popup alert."""
        self.alert_dismissed = False
        new_device = self.scanner.create_simulated_unknown_device()
        self.devices.insert(0, new_device)
        self._refresh_dashboard()
        self._show_unknown_alert_popup(new_device)

    # ------------------------------------------------------------------
    # Rendering & Interactions
    # ------------------------------------------------------------------
    def _refresh_dashboard(self) -> None:
        summary = compute_summary(self.devices, self.scanner.last_scan_time)
        for key, lbl in self.summary_value_labels.items():
            lbl.configure(text=summary[key])
        self._update_alert_banner()
        self._render_device_rows()

    def _render_device_rows(self) -> None:
        for child in self.table_scroll.winfo_children():
            child.destroy()

        if not self.devices:
            self.table_container.grid_remove()
            self.empty_state_frame.grid()
            self.count_pill.configure(text="0")
            self.preview_empty_btn.configure(text="Load Mock Devices")
            return

        self.empty_state_frame.grid_remove()
        self.table_container.grid()
        self.preview_empty_btn.configure(text="Preview Empty State")

        filtered = filter_devices(
            self.devices,
            query=self.search_var.get(),
            status_filter=self.filter_var.get(),
        )
        self.count_pill.configure(text=str(len(filtered)))

        for row_idx, device in enumerate(filtered):
            row_bg = Colors.BG_CARD if row_idx % 2 == 0 else Colors.BG_SIDEBAR
            row_frame = ctk.CTkFrame(
                self.table_scroll,
                corner_radius=Layout.CORNER_RADIUS_CONTROL,
                fg_color=row_bg,
            )
            row_frame.grid(row=row_idx, column=0, columnspan=7, sticky="ew", pady=2)
            self._configure_table_columns(row_frame)

            # Col 0: Device Icon + Name
            name_cell = ctk.CTkFrame(row_frame, fg_color="transparent")
            name_cell.grid(row=0, column=0, padx=12, pady=Layout.PAD_ROW_Y, sticky="w")

            icon_char = DEVICE_TYPE_ICONS.get(device.device_type, ICONS["unknown"])
            ctk.CTkLabel(
                name_cell,
                text=icon_char,
                font=(Fonts.FAMILY_SANS, 14),
                text_color=Colors.ACCENT_CYAN,
            ).pack(side="left", padx=(0, 8))

            ctk.CTkLabel(
                name_cell,
                text=device.name,
                font=Fonts.BODY_BOLD,
                text_color=Colors.TEXT_MAIN,
            ).pack(side="left")

            # Col 1: IP Address
            ctk.CTkLabel(
                row_frame,
                text=device.ip_address,
                font=Fonts.MONO,
                text_color=Colors.TEXT_MAIN,
            ).grid(row=0, column=1, padx=12, pady=Layout.PAD_ROW_Y, sticky="w")

            # Col 2: MAC Address
            ctk.CTkLabel(
                row_frame,
                text=device.mac_address,
                font=Fonts.MONO,
                text_color=Colors.TEXT_SECONDARY,
            ).grid(row=0, column=2, padx=12, pady=Layout.PAD_ROW_Y, sticky="w")

            # Col 3: Device Type
            ctk.CTkLabel(
                row_frame,
                text=device.device_type,
                font=Fonts.BODY,
                text_color=Colors.TEXT_SECONDARY,
            ).grid(row=0, column=3, padx=12, pady=Layout.PAD_ROW_Y, sticky="w")

            # Col 4: Colored Status Pill
            style = STATUS_STYLES.get(device.status, STATUS_STYLES["Offline"])
            pill = ctk.CTkFrame(
                row_frame,
                corner_radius=Layout.CORNER_RADIUS_PILL,
                fg_color=style["fg"],
            )
            pill.grid(row=0, column=4, padx=12, pady=Layout.PAD_ROW_Y, sticky="w")

            ctk.CTkLabel(
                pill,
                text=f"● {device.status}",
                font=Fonts.SMALL_BOLD,
                text_color=style["text"],
                padx=10,
                pady=3,
            ).pack()

            # Col 5: Last Seen
            ctk.CTkLabel(
                row_frame,
                text=device.last_seen,
                font=Fonts.MONO,
                text_color=Colors.TEXT_SECONDARY,
            ).grid(row=0, column=5, padx=12, pady=Layout.PAD_ROW_Y, sticky="w")

            # Col 6: Action Menu Button
            action_btn = ctk.CTkButton(
                row_frame,
                text=ICONS["menu"],
                width=34,
                height=28,
                corner_radius=6,
                fg_color=Colors.BG_ELEVATED,
                hover_color=Colors.BORDER_SUBTLE,
                text_color=Colors.TEXT_MAIN,
                font=Fonts.BODY_BOLD,
            )
            action_btn.configure(
                command=lambda d=device, w=action_btn: self._show_row_menu(d, w)
            )
            action_btn.grid(row=0, column=6, padx=12, pady=Layout.PAD_ROW_Y, sticky="e")

    def _show_row_menu(self, device: DeviceRecord, widget: ctk.CTkButton) -> None:
        menu = tk.Menu(
            self,
            tearoff=0,
            bg=Colors.BG_ELEVATED,
            fg=Colors.TEXT_MAIN,
            activebackground=Colors.ACCENT_CYAN_SOFT,
            activeforeground=Colors.ACCENT_CYAN,
            bd=0,
        )
        menu.add_command(
            label="Mark as Trusted (Online)",
            command=lambda: self._trust_device_record(device),
        )
        menu.add_command(
            label="Copy MAC Address",
            command=lambda: self._copy_to_clipboard(device.mac_address),
        )
        menu.add_separator()
        menu.add_command(
            label="Remove Entry",
            command=lambda: self._remove_device(device.device_id),
        )
        x = widget.winfo_rootx() - 120
        y = widget.winfo_rooty() + widget.winfo_height() + 4
        menu.tk_popup(x, y)

    def _copy_to_clipboard(self, value: str) -> None:
        self.clipboard_clear()
        self.clipboard_append(value)

    def _remove_device(self, device_id: int) -> None:
        self.devices = [d for d in self.devices if d.device_id != device_id]
        self._refresh_dashboard()

    def _toggle_empty_preview(self) -> None:
        if self.devices:
            self.devices = []
            self.scanner.last_scan_time = None
        else:
            self.alert_dismissed = False
            self.devices = self.scanner.get_initial_mock_devices()
        self._refresh_dashboard()

    # ------------------------------------------------------------------
    # Scanning / Loading State
    # ------------------------------------------------------------------
    def start_scan(self) -> None:
        if self.is_scanning:
            return
        self.is_scanning = True
        self.alert_dismissed = False
        self._scan_dot_step = 0
        self.scan_button.configure(state="disabled", text="Scanning...")
        self.scan_progress.set(0)
        self.scanning_pct_label.configure(text="0%")
        self.scanning_banner.grid()
        self._animate_scanning_indicator()

        thread = threading.Thread(target=self._run_scan_worker, daemon=True)
        thread.start()

    def _animate_scanning_indicator(self) -> None:
        if not self.is_scanning:
            return
        dots = "." * ((self._scan_dot_step % 3) + 1)
        self.scanning_status_label.configure(
            text=f"{ICONS['refresh']}  Scanning your authorized local network{dots}"
        )
        self._scan_dot_step += 1
        self.after(350, self._animate_scanning_indicator)

    def _run_scan_worker(self) -> None:
        def on_progress(fraction: float) -> None:
            self.after(0, lambda f=fraction: self._update_scan_progress(f))

        discovered = self.scanner.scan_network(progress_callback=on_progress)
        self.after(0, lambda: self._finish_scan(discovered))

    def _update_scan_progress(self, fraction: float) -> None:
        self.scan_progress.set(fraction)
        self.scanning_pct_label.configure(text=f"{int(fraction * 100)}%")

    def _finish_scan(self, discovered: List[DeviceRecord]) -> None:
        self.is_scanning = False
        self.devices = discovered
        self.scanning_banner.grid_remove()
        self.scan_button.configure(
            state="normal",
            text=f"{ICONS['refresh']}  Scan Network",
        )
        self._refresh_dashboard()

        unknowns = self.scanner.detect_unknown_devices(self.devices)
        if unknowns:
            self._show_unknown_alert_popup(unknowns[0])


if __name__ == "__main__":
    app = WiFiWatchApp(start_with_mock_data=True)
    app.mainloop()
```
