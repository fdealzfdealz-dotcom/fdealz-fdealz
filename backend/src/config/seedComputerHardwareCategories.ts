import { logger } from "./logger";
import { prisma } from "./prisma";

interface SubgroupNode {
  name: string;
  items: string[];
}

interface GroupNode {
  name: string;
  subgroups: SubgroupNode[];
}

const COMPUTER_HARDWARE_TREE: GroupNode[] = [
  {
    name: "Computer Systems",
    subgroups: [
      {
        name: "Desktop Computers",
        items: [
          "All-in-One PCs",
          "Mini PCs",
          "Gaming Desktops",
          "Workstation PCs",
          "Barebone PCs",
        ],
      },
      {
        name: "Laptop Computers",
        items: [
          "Standard Laptops",
          "Gaming Laptops",
          "Business Laptops",
          "Ultrabooks",
          "Chromebooks",
          "2-in-1 Laptops",
        ],
      },
      {
        name: "Other Computer Systems",
        items: [
          "Tablets & Convertible Computers",
          "Thin Clients",
          "Workstations",
          "Industrial Computers",
        ],
      },
      {
        name: "Single Board Computers",
        items: [
          "Raspberry Pi Boards",
          "Arduino-Compatible Computer Boards",
          "Mini Computer Boards",
        ],
      },
    ],
  },
  {
    name: "Computer Internal Components",
    subgroups: [
      {
        name: "Motherboards",
        items: [
          "Intel Motherboards",
          "AMD Motherboards",
          "ATX Motherboards",
          "Micro-ATX Motherboards",
          "Mini-ITX Motherboards",
          "Server Motherboards",
        ],
      },
      {
        name: "Processors (CPU)",
        items: [
          "Intel Processors",
          "AMD Processors",
          "Desktop CPUs",
          "Laptop CPUs",
          "Server CPUs",
        ],
      },
      {
        name: "Graphics Cards (GPU)",
        items: [
          "Gaming Graphics Cards",
          "Workstation Graphics Cards",
          "Professional Graphics Cards",
          "External Graphics Cards",
        ],
      },
      {
        name: "Other Internal Cards",
        items: [
          "Sound Cards",
          "Network Interface Cards",
          "Capture Cards",
          "RAID Controllers",
          "Storage Controllers",
          "I/O Controller Cards",
          "Internal Expansion Cards",
        ],
      },
    ],
  },
  {
    name: "Memory & RAM",
    subgroups: [
      {
        name: "Desktop RAM",
        items: ["DDR2", "DDR3", "DDR4", "DDR5"],
      },
      {
        name: "Laptop RAM",
        items: ["SO-DIMM DDR3", "SO-DIMM DDR4", "SO-DIMM DDR5"],
      },
      {
        name: "Server RAM",
        items: ["ECC RAM", "Registered RAM", "Unbuffered RAM"],
      },
      {
        name: "Other Memory Products",
        items: [
          "Graphics Memory",
          "Memory Modules",
          "RAM Heatsinks",
          "RAM Accessories",
        ],
      },
    ],
  },
  {
    name: "Storage Devices",
    subgroups: [
      {
        name: "Hard Disk Drives (HDD)",
        items: [
          "Desktop HDD",
          "Laptop HDD",
          "Enterprise HDD",
          "Surveillance HDD",
          "NAS HDD",
        ],
      },
      {
        name: "Solid State Drives (SSD)",
        items: [
          "SATA SSD",
          "M.2 SATA SSD",
          "M.2 NVMe SSD",
          "PCIe SSD",
          "U.2 SSD",
          "External SSD",
        ],
      },
      {
        name: "Other Storage",
        items: [
          "USB Flash Drives",
          "SD Cards",
          "MicroSD Cards",
          "CompactFlash Cards",
        ],
      },
      {
        name: "Optical Drives",
        items: ["CD Drives", "DVD Drives", "Blu-ray Drives"],
      },
      {
        name: "Storage Accessories",
        items: [
          "External Hard Drive Enclosures",
          "SSD Enclosures",
          "HDD Docking Stations",
          "NAS Storage Devices",
        ],
      },
    ],
  },
  {
    name: "Computer Peripherals",
    subgroups: [
      {
        name: "Keyboards",
        items: [
          "Wired Keyboards",
          "Wireless Keyboards",
          "Mechanical Keyboards",
          "Membrane Keyboards",
          "Gaming Keyboards",
          "Numeric Keypads",
        ],
      },
      {
        name: "Mice & Pointing Devices",
        items: [
          "Wired Mouse",
          "Wireless Mouse",
          "Gaming Mouse",
          "Optical Mouse",
          "Laser Mouse",
          "Trackball Mouse",
          "Mouse Pads",
        ],
      },
      {
        name: "Monitors",
        items: [
          "LED Monitors",
          "LCD Monitors",
          "IPS Monitors",
          "OLED Monitors",
          "Gaming Monitors",
          "Curved Monitors",
          "Touchscreen Monitors",
        ],
      },
      {
        name: "Other Peripherals",
        items: [
          "Webcams",
          "Printers",
          "Scanners",
          "Barcode Scanners",
          "Barcode Readers",
          "Drawing Tablets",
          "Graphics Tablets",
          "Joysticks & Game Controllers",
          "KVM Switches",
          "USB Hubs",
          "Docking Stations",
        ],
      },
    ],
  },
  {
    name: "Cables & Connectors",
    subgroups: [
      {
        name: "USB Cables & Connectors",
        items: [
          "USB Type-A",
          "USB Type-B",
          "USB Type-C",
          "Micro USB",
          "Mini USB",
          "USB 2.0",
          "USB 3.x",
          "USB4",
        ],
      },
      {
        name: "Video Cables & Connectors",
        items: [
          "HDMI",
          "Mini HDMI",
          "Micro HDMI",
          "DisplayPort",
          "Mini DisplayPort",
          "VGA",
          "DVI",
        ],
      },
      {
        name: "Ethernet Cables & Connectors",
        items: [
          "Cat5",
          "Cat5e",
          "Cat6",
          "Cat6a",
          "Cat7",
          "Cat8",
          "RJ45 Plugs",
          "RJ45 Sockets",
          "RJ45 Couplers",
          "Keystone Jacks",
        ],
      },
      {
        name: "Internal Data & Power Cables",
        items: [
          "SATA Cables",
          "IDE / PATA Cables",
          "PCIe Power Cables",
          "ATX Power Cables",
          "Ribbon Cables",
          "Internal Computer Cables",
        ],
      },
      {
        name: "Audio Cables & Connectors",
        items: [
          "3.5mm Connectors",
          "6.35mm Connectors",
          "RCA Connectors",
          "XLR Connectors",
          "Banana Connectors",
          "Speaker Connectors",
          "Optical Audio Cables",
        ],
      },
      {
        name: "Other Cables & Accessories",
        items: [
          "DC Power Cables & Barrel Connectors",
          "Fiber Optic Cables & Connectors",
          "Coaxial Cables & Connectors",
          "Cable Adapters",
          "Cable Splitters",
          "Cable Extenders",
          "Cable Couplers",
          "Cable Converters",
          "Cable Management Accessories",
        ],
      },
    ],
  },
  {
    name: "Networking Hardware",
    subgroups: [
      {
        name: "Network Connectivity",
        items: [
          "Routers",
          "Wired Routers",
          "Wireless Routers",
          "4G Routers",
          "5G Routers",
          "Modems",
          "Fiber ONTs",
        ],
      },
      {
        name: "Network Distribution",
        items: [
          "Unmanaged Switches",
          "Managed Switches",
          "PoE Switches",
          "Gigabit Switches",
          "Network Hubs",
          "Wireless Access Points",
        ],
      },
      {
        name: "Network Adapters",
        items: [
          "USB Wi-Fi Adapters",
          "PCIe Wi-Fi Cards",
          "Bluetooth Adapters",
          "Network Interface Cards",
        ],
      },
      {
        name: "Network Infrastructure",
        items: [
          "Repeaters",
          "Wi-Fi Extenders",
          "Mesh Wi-Fi Systems",
          "Network Bridges",
          "Gateways",
          "SFP Modules",
          "Media Converters",
          "Patch Panels",
          "Network Cabinets",
          "Network Racks",
        ],
      },
      {
        name: "Network Testing",
        items: ["Network Cable Testers", "Network Testing Equipment"],
      },
    ],
  },
  {
    name: "Power Supply & Electrical Components",
    subgroups: [
      {
        name: "Computer Power Supplies",
        items: [
          "ATX PSU",
          "SFX PSU",
          "Modular PSU",
          "Non-Modular PSU",
          "Server PSU",
        ],
      },
      {
        name: "Power Adapters & Cables",
        items: [
          "Laptop Power Adapters",
          "Desktop Power Cables",
          "DC Adapters",
          "AC Adapters",
          "USB-C PD Chargers",
        ],
      },
      {
        name: "Power Protection",
        items: [
          "UPS Systems",
          "Surge Protectors",
          "Power Distribution Units",
          "Voltage Regulators",
        ],
      },
      {
        name: "Batteries & Power Modules",
        items: [
          "Power Banks",
          "Battery Packs",
          "CMOS Batteries",
          "Laptop Batteries",
          "Power Conversion Modules",
        ],
      },
    ],
  },
  {
    name: "Cooling & Thermal Management",
    subgroups: [
      {
        name: "Coolers & Fans",
        items: [
          "CPU Air Coolers",
          "CPU Liquid Coolers",
          "AIO Coolers",
          "GPU Coolers",
          "Cabinet Fans",
          "CPU Fans",
          "Laptop Cooling Fans",
          "Server Cooling Fans",
        ],
      },
      {
        name: "Thermal Components",
        items: ["Heatsinks", "Thermal Paste", "Thermal Pads", "Dust Filters"],
      },
      {
        name: "Liquid Cooling Components",
        items: [
          "Radiators",
          "Pumps",
          "Reservoirs",
          "Water Blocks",
          "Cooling Tubes",
          "Coolant",
        ],
      },
      {
        name: "Cooling Accessories",
        items: ["Fan Controllers", "Laptop Cooling Pads"],
      },
    ],
  },
  {
    name: "Computer Cases & Enclosures",
    subgroups: [
      {
        name: "Computer Cases",
        items: [
          "Full Tower",
          "Mid Tower",
          "Mini Tower",
          "Small Form Factor",
          "Gaming Cabinets",
          "Mini PC Cases",
          "Server Cases",
          "Server Chassis",
          "Rackmount Chassis",
        ],
      },
      {
        name: "Enclosures & Mounting Parts",
        items: [
          "External HDD Enclosures",
          "External SSD Enclosures",
          "Drive Caddies",
          "Optical Drive Enclosures",
          "Motherboard Trays",
          "Cabinet Panels",
          "Mounting Brackets",
          "Cabinet Accessories",
        ],
      },
    ],
  },
  {
    name: "Audio & Video Hardware",
    subgroups: [
      {
        name: "Audio Devices",
        items: [
          "Computer Speakers",
          "Subwoofers",
          "Headphones",
          "Headsets",
          "Microphones",
          "USB Microphones",
          "Soundbars",
        ],
      },
      {
        name: "Audio Processing",
        items: [
          "External Sound Cards",
          "Audio Interfaces",
          "DAC Converters",
          "Amplifiers",
          "Audio Mixers",
        ],
      },
      {
        name: "Video Hardware",
        items: [
          "HDMI Splitters",
          "HDMI Switches",
          "Video Capture Devices",
          "Video Converters",
          "Display Adapters",
          "Projectors",
          "Projector Accessories",
        ],
      },
    ],
  },
  {
    name: "Expansion Cards & Adapters",
    subgroups: [
      {
        name: "Expansion Cards",
        items: [
          "PCI Expansion Cards",
          "PCIe Expansion Cards",
          "USB Expansion Cards",
          "SATA Expansion Cards",
          "M.2 Expansion Cards",
          "NVMe Expansion Cards",
          "FireWire Cards",
          "Thunderbolt Cards",
          "Serial Port Cards",
          "Parallel Port Cards",
        ],
      },
      {
        name: "Risers & Conversion Adapters",
        items: [
          "Riser Cards",
          "PCIe Riser Cables",
          "Graphics Card Adapters",
          "M.2 to SATA Adapters",
          "SATA to USB Adapters",
          "USB to Ethernet Adapters",
          "Multiport Adapter Cards",
        ],
      },
    ],
  },
  {
    name: "Laptop Parts & Accessories",
    subgroups: [
      {
        name: "Laptop Replacement Parts",
        items: [
          "Laptop Screens",
          "LCD Screens",
          "LED Screens",
          "IPS Screens",
          "OLED Screens",
          "Touchscreen Displays",
          "Laptop Keyboards",
          "Laptop Touchpads",
          "Laptop Hinges",
          "Laptop Bezels",
          "Laptop Covers",
          "Laptop Palm Rests",
        ],
      },
      {
        name: "Laptop Internal Components",
        items: [
          "Laptop Motherboards",
          "Laptop Cooling Fans",
          "Laptop Heatsinks",
          "Laptop Speakers",
          "Laptop Webcams",
          "Laptop DC Jacks",
          "Laptop Charging Ports",
          "Laptop Batteries",
          "Laptop RAM",
          "Laptop SSDs",
          "Laptop Wi-Fi Cards",
          "Laptop Screen Cables",
          "Laptop Flex Cables",
          "Laptop Internal Connectors",
        ],
      },
      {
        name: "Laptop Accessories",
        items: [
          "Laptop Docking Stations",
          "Laptop Stands",
          "Laptop Bags",
          "Laptop Sleeves",
          "Laptop Adapters",
        ],
      },
    ],
  },
  {
    name: "Server & Data Centre Hardware",
    subgroups: [
      {
        name: "Servers",
        items: ["Rack Servers", "Tower Servers", "Blade Servers"],
      },
      {
        name: "Server Components",
        items: [
          "Server Motherboards",
          "Server Processors",
          "Server Memory",
          "Server RAM Modules",
          "Server Hard Drives",
          "Enterprise SSDs",
          "Server Power Supplies",
          "Server Cooling Fans",
          "Server Chassis",
        ],
      },
      {
        name: "Server Connectivity & Infrastructure",
        items: [
          "Server RAID Cards",
          "Server Network Cards",
          "Fibre Channel Cards",
          "HBA Cards",
          "Server Racks",
          "Rack Rails",
          "Rack Shelves",
          "Rack Cable Management",
          "KVM Consoles",
          "Server UPS",
          "NAS Servers",
          "SAN Hardware",
        ],
      },
    ],
  },
  {
    name: "Computer Electronic Components",
    subgroups: [
      {
        name: "Integrated Circuits (ICs)",
        items: [
          "Microcontrollers",
          "Microprocessors",
          "Logic ICs",
          "Memory ICs",
          "Power Management ICs",
          "Audio ICs",
          "Interface ICs",
          "Driver ICs",
        ],
      },
      {
        name: "Discrete Components",
        items: [
          "NPN Transistors",
          "PNP Transistors",
          "MOSFETs",
          "IGBTs",
          "Rectifier Diodes",
          "Zener Diodes",
          "Schottky Diodes",
          "LEDs",
        ],
      },
      {
        name: "Passive Components",
        items: [
          "Fixed Resistors",
          "Variable Resistors",
          "SMD Resistors",
          "Ceramic Capacitors",
          "Electrolytic Capacitors",
          "Tantalum Capacitors",
          "Film Capacitors",
          "Inductors & Coils",
          "Crystals & Oscillators",
        ],
      },
      {
        name: "Switching & Protection",
        items: [
          "Relays",
          "Fuses",
          "Push Button Switches",
          "Toggle Switches",
          "Slide Switches",
          "DIP Switches",
        ],
      },
      {
        name: "Connectors & PCB Products",
        items: [
          "Pin Headers",
          "Female Headers",
          "JST Connectors",
          "Molex Connectors",
          "FFC / FPC Connectors",
          "PCB Terminal Blocks",
          "Wire-to-Board Connectors",
          "Board-to-Board Connectors",
          "Blank PCBs",
          "Prototype Boards",
          "Development Boards",
        ],
      },
      {
        name: "Electronic Modules & Soldering",
        items: [
          "Voltage Regulators",
          "DC-DC Converters",
          "Buck Converters",
          "Boost Converters",
          "Sensor Modules",
          "Relay Modules",
          "Solder Wire",
          "Solder Paste",
          "Flux",
          "Desoldering Wick",
        ],
      },
    ],
  },
  {
    name: "Computer Accessories",
    subgroups: [
      {
        name: "USB Accessories",
        items: [
          "USB Hubs",
          "USB OTG Adapters",
          "USB Extension Cables",
          "USB Splitters",
          "USB Converters",
        ],
      },
      {
        name: "Monitor Accessories",
        items: [
          "Monitor Stands",
          "Monitor Arms",
          "Monitor Mounts",
          "Screen Protectors",
        ],
      },
      {
        name: "Keyboard & Mouse Accessories",
        items: [
          "Keycaps",
          "Keyboard Switches",
          "Keyboard Cables",
          "Wrist Rests",
          "Mouse Skates",
          "Mouse Bungees",
          "Mouse Grips",
        ],
      },
      {
        name: "Cable & General Accessories",
        items: [
          "Cable Clips",
          "Cable Ties",
          "Cable Sleeves",
          "Cable Labels",
          "Cable Organizers",
          "Computer Stands",
          "Laptop Stands",
          "Cooling Pads",
          "Dust Covers",
          "Privacy Filters",
          "Cleaning Kits",
          "Computer Tool Kits",
        ],
      },
    ],
  },
  {
    name: "Gaming Hardware",
    subgroups: [
      {
        name: "Gaming Systems",
        items: ["Gaming PCs", "Gaming Laptops", "Gaming Console Hardware"],
      },
      {
        name: "Gaming Peripherals",
        items: [
          "Gaming Monitors",
          "Gaming Keyboards",
          "Gaming Mice",
          "Gaming Headsets",
          "Gaming Controllers",
          "Gamepads",
          "Joysticks",
          "Racing Wheels",
          "Flight Sim Controllers",
        ],
      },
      {
        name: "Gaming Accessories & VR",
        items: [
          "Gaming Chairs",
          "Gaming Desks",
          "Gaming Mouse Pads",
          "Gaming Capture Cards",
          "VR Headsets",
          "AR Headsets",
          "VR Controllers",
          "Console Storage",
          "Console Cooling Accessories",
        ],
      },
    ],
  },
  {
    name: "Computer Security & Surveillance Hardware",
    subgroups: [
      {
        name: "Surveillance Hardware",
        items: [
          "Security Cameras",
          "IP Cameras",
          "DVR Systems",
          "NVR Systems",
          "Video Capture Cards",
        ],
      },
      {
        name: "Access & Device Security",
        items: [
          "Biometric Devices",
          "Fingerprint Readers",
          "Smart Card Readers",
          "RFID Readers",
          "USB Security Keys",
          "Hardware Authentication Devices",
          "Kensington Locks",
          "Laptop Security Locks",
        ],
      },
      {
        name: "Network Security",
        items: [
          "Hardware Firewalls",
          "Network Security Appliances",
          "Privacy Shutters",
        ],
      },
    ],
  },
  {
    name: "Computer Input & Output Devices",
    subgroups: [
      {
        name: "Input Devices",
        items: [
          "Keyboards",
          "Mice",
          "Trackballs",
          "Touchpads",
          "Touchscreens",
          "Scanners",
          "Barcode Readers",
          "Graphics Tablets",
          "Joysticks",
          "Microphones",
        ],
      },
      {
        name: "Output Devices",
        items: [
          "Monitors",
          "Printers",
          "Speakers",
          "Projectors",
          "Plotters",
          "Display Panels",
        ],
      },
      {
        name: "Combined Input / Output Devices",
        items: [
          "Touchscreen Monitors",
          "Multifunction Printers",
          "Headsets",
          "Interactive Displays",
        ],
      },
    ],
  },
  {
    name: "Computer Testing, Repair & Maintenance",
    subgroups: [
      {
        name: "Repair Tools",
        items: [
          "Screwdriver Sets",
          "Precision Screwdrivers",
          "Opening Tools",
          "Spudgers",
          "Tweezers",
          "Pliers",
        ],
      },
      {
        name: "Testing Equipment",
        items: [
          "Digital Multimeters",
          "Cable Testers",
          "Network Testers",
          "USB Testers",
          "Power Supply Testers",
          "Component Testers",
        ],
      },
      {
        name: "Soldering Equipment",
        items: [
          "Soldering Stations",
          "Soldering Irons",
          "Hot Air Rework Stations",
          "Desoldering Pumps",
        ],
      },
      {
        name: "Diagnostic Tools",
        items: [
          "POST Cards",
          "Motherboard Test Cards",
          "USB Diagnostic Devices",
        ],
      },
      {
        name: "Cleaning & Repair Supplies",
        items: [
          "Compressed Air Dusters",
          "Cleaning Brushes",
          "Isopropyl Alcohol",
          "Thermal Paste",
          "Contact Cleaners",
          "Replacement ICs",
          "Replacement Ports",
          "Replacement Connectors",
          "Replacement Fuses",
          "Replacement Capacitors",
        ],
      },
    ],
  },
  {
    name: "Computer Cables, Wiring & Internal Wiring Accessories",
    subgroups: [
      {
        name: "Internal Wiring",
        items: [
          "Internal Power Cables",
          "SATA Data Cables",
          "SATA Power Cables",
          "Molex Power Cables",
          "PCIe Power Cables",
          "ATX 24-Pin Cables",
          "CPU 4-Pin / 8-Pin Cables",
        ],
      },
      {
        name: "Case & Lighting Wiring",
        items: [
          "Front Panel Cables",
          "Fan Extension Cables",
          "RGB / ARGB Cables",
          "USB Front Panel Cables",
          "Audio Front Panel Cables",
        ],
      },
      {
        name: "External & Custom Wiring",
        items: [
          "Display Cables",
          "Network Patch Cables",
          "Custom Sleeved Cables",
          "Wire Connectors",
          "Cable Extensions",
          "Cable Splitters",
        ],
      },
    ],
  },
  {
    name: "Embedded Computing & Development Hardware",
    subgroups: [
      {
        name: "Development Platforms",
        items: [
          "Single Board Computers",
          "Microcontroller Boards",
          "Development Kits",
          "FPGA Boards",
          "SoC Development Boards",
          "Industrial Control Boards",
        ],
      },
      {
        name: "Embedded Components",
        items: [
          "Embedded Processors",
          "Embedded Memory",
          "Embedded Storage",
          "GPIO Expansion Boards",
          "Sensor Boards",
        ],
      },
      {
        name: "Communication & Interface Modules",
        items: [
          "Wi-Fi Modules",
          "Bluetooth Modules",
          "GSM Modules",
          "GPS Modules",
          "LoRa Modules",
          "Display Modules",
          "Touchscreen Modules",
          "Robotics Controller Boards",
        ],
      },
    ],
  },
  {
    name: "Computer Power & Battery Accessories",
    subgroups: [
      {
        name: "Chargers & Power Cords",
        items: [
          "Laptop Chargers",
          "Universal Laptop Chargers",
          "USB-C PD Chargers",
          "Desktop Power Cords",
          "IEC Power Cables",
          "Power Extension Boards",
        ],
      },
      {
        name: "Battery Products",
        items: [
          "Battery Chargers",
          "Rechargeable Batteries",
          "CMOS Battery Holders",
          "UPS Replacement Batteries",
        ],
      },
      {
        name: "Power Accessories",
        items: [
          "DC Power Connectors",
          "Power Adapters",
          "Power Supply Cooling Fans",
          "Power Supply Testers",
        ],
      },
    ],
  },
  {
    name: "Computer Storage & Data Transfer Accessories",
    subgroups: [
      {
        name: "Card Readers",
        items: [
          "USB Card Readers",
          "SD Card Readers",
          "MicroSD Card Readers",
          "Multi-Card Readers",
        ],
      },
      {
        name: "Drive Tools & Adapters",
        items: [
          "HDD Duplicators",
          "SSD Duplicators",
          "HDD Docking Stations",
          "Drive Adapters",
          "Drive Caddies",
          "SATA to USB Converters",
          "NVMe to USB Enclosures",
          "M.2 to PCIe Adapters",
          "Data Transfer Cables",
          "External Drive Cases",
        ],
      },
    ],
  },
  {
    name: "Computer Printing & Office Hardware",
    subgroups: [
      {
        name: "Printing Devices",
        items: [
          "Printers",
          "Multifunction Printers",
          "Barcode Printers",
          "Thermal Receipt Printers",
          "Label Printers",
          "Plotters",
        ],
      },
      {
        name: "Printer Parts & Supplies",
        items: [
          "Printer Printheads",
          "Printer Rollers",
          "Printer Trays",
          "Printer Cables",
          "Printer Adapters",
          "Printer Servers",
          "USB Print Servers",
          "Paper Feed Components",
          "Ink Cartridges",
          "Toner Cartridges",
          "Printer Ribbons",
          "Thermal Printer Paper",
          "Label Rolls",
        ],
      },
    ],
  },
  {
    name: "Optical & Legacy Computer Hardware",
    subgroups: [
      {
        name: "Optical & Removable Drives",
        items: [
          "CD-ROM Drives",
          "DVD-ROM Drives",
          "Blu-ray Drives",
          "Floppy Disk Drives",
        ],
      },
      {
        name: "Legacy Controllers & Interfaces",
        items: [
          "Floppy Disk Controllers",
          "IDE Controllers",
          "SCSI Controllers",
          "Parallel Port Adapters",
          "Serial Port Adapters",
          "PS/2 Adapters",
          "Legacy VGA Adapters",
          "Legacy Computer Cables",
          "Legacy Storage Devices",
        ],
      },
    ],
  },
  {
    name: "Computer Display & Mounting Hardware",
    subgroups: [
      {
        name: "Display Mounting",
        items: [
          "Monitor Mounts",
          "VESA Mounts",
          "Monitor Arms",
          "Dual Monitor Stands",
          "Triple Monitor Stands",
          "Wall Mount Brackets",
          "Projector Mounts",
        ],
      },
      {
        name: "Display Connectivity",
        items: [
          "Display Adapters",
          "Display Converters",
          "Display Splitters",
          "Display Switches",
          "Video Extenders",
          "DisplayPort Docking Stations",
          "HDMI Extenders",
        ],
      },
    ],
  },
  {
    name: "Computer Communication & Interface Hardware",
    subgroups: [
      {
        name: "Interface Hardware",
        items: [
          "USB Interfaces",
          "Serial Interfaces",
          "Parallel Interfaces",
          "Thunderbolt Interfaces",
          "FireWire Interfaces",
          "PCI Interfaces",
          "PCIe Interfaces",
          "SATA Interfaces",
          "SAS Interfaces",
          "SCSI Interfaces",
        ],
      },
      {
        name: "Industrial & Embedded Interfaces",
        items: [
          "I2C Interfaces",
          "SPI Interfaces",
          "CAN Bus Interfaces",
          "RS232 Adapters",
          "RS485 Adapters",
          "UART Adapters",
        ],
      },
    ],
  },
  {
    name: "Computer Consumables & Replacement Parts",
    subgroups: [
      {
        name: "Printing Consumables",
        items: [
          "Printer Ink Cartridges",
          "Toner Cartridges",
          "Printer Ribbons",
          "Thermal Printer Paper",
          "Label Rolls",
        ],
      },
      {
        name: "Maintenance Consumables",
        items: ["Thermal Paste", "Thermal Pads", "Cleaning Materials"],
      },
      {
        name: "Replacement Hardware",
        items: [
          "Replacement Fans",
          "Replacement Cables",
          "Replacement Connectors",
          "Replacement Power Jacks",
          "Replacement Buttons",
          "Replacement Switches",
          "Replacement Heatsinks",
          "Replacement Screws",
          "Replacement Mounting Hardware",
        ],
      },
    ],
  },
  {
    name: "Miscellaneous Computer Hardware",
    subgroups: [
      {
        name: "General & Speciality Products",
        items: [
          "USB Gadgets",
          "Computer Gadgets",
          "Electronic Accessories",
          "Hardware Conversion Devices",
          "Interface Conversion Devices",
          "Computer Connectivity Products",
          "Computer DIY Kits",
          "Computer Hardware Bundles",
          "Computer Component Kits",
          "Miscellaneous Computer Parts",
        ],
      },
    ],
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function claimUniqueSlug(base: string, used: Set<string>, prefix?: string): string {
  const candidate = base || "category";
  if (!used.has(candidate)) {
    used.add(candidate);
    return candidate;
  }
  if (prefix) {
    const prefixed = `${prefix}-${candidate}`;
    if (!used.has(prefixed)) {
      used.add(prefixed);
      return prefixed;
    }
  }
  let n = 2;
  while (used.has(`${candidate}-${n}`)) n += 1;
  const finalSlug = `${candidate}-${n}`;
  used.add(finalSlug);
  return finalSlug;
}

/**
 * Seeds the 30 main categories (Computer Systems ... Miscellaneous Computer Hardware)
 * with their subgroup headings and product-type subcategories. Idempotent:
 * promotes any legacy "computer-hardware" wrapper children to top-level and
 * creates only missing groups/subgroups/items.
 */
export async function ensureComputerHardwareCategories(): Promise<void> {
  // If an earlier run created a single "computer-hardware" wrapper, promote its
  // 30 groups to top-level Main Categories so all 30 points are directly visible.
  const legacyRoot = await prisma.category.findUnique({
    where: { slug: "computer-hardware" },
    select: { id: true },
  });
  if (legacyRoot) {
    await prisma.category.updateMany({
      where: { parentId: legacyRoot.id },
      data: { parentId: null },
    });
    await prisma.category.delete({ where: { id: legacyRoot.id } });
  }

  const existingCategories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true },
  });
  const existingSlugs = new Set(existingCategories.map((c) => c.slug));
  const byParentAndName = new Map<string, { id: string; slug: string }>();
  for (const c of existingCategories) {
    byParentAndName.set(`${c.parentId ?? "ROOT"}::${c.name.toLowerCase()}`, {
      id: c.id,
      slug: c.slug,
    });
  }

  let createdCount = 0;

  for (let gIdx = 0; gIdx < COMPUTER_HARDWARE_TREE.length; gIdx++) {
    const group = COMPUTER_HARDWARE_TREE[gIdx];
    const groupKey = `ROOT::${group.name.toLowerCase()}`;
    let groupEntry = byParentAndName.get(groupKey);
    if (!groupEntry) {
      const groupSlug = claimUniqueSlug(slugify(group.name), existingSlugs, "ch");
      const created = await prisma.category.create({
        data: {
          name: group.name,
          slug: groupSlug,
          parentId: null,
          isActive: true,
          sortOrder: 10 + gIdx,
        },
        select: { id: true, slug: true },
      });
      groupEntry = created;
      byParentAndName.set(groupKey, created);
      createdCount += 1;
    }

    for (let sIdx = 0; sIdx < group.subgroups.length; sIdx++) {
      const subgroup = group.subgroups[sIdx];
      const subKey = `${groupEntry.id}::${subgroup.name.toLowerCase()}`;
      let subEntry = byParentAndName.get(subKey);
      if (!subEntry) {
        const subSlug = claimUniqueSlug(
          slugify(subgroup.name),
          existingSlugs,
          groupEntry.slug
        );
        const created = await prisma.category.create({
          data: {
            name: subgroup.name,
            slug: subSlug,
            parentId: groupEntry.id,
            isActive: true,
            sortOrder: sIdx,
          },
          select: { id: true, slug: true },
        });
        subEntry = created;
        byParentAndName.set(subKey, created);
        createdCount += 1;
      }

      const missingItems = subgroup.items.filter(
        (itemName) =>
          !byParentAndName.has(`${subEntry.id}::${itemName.toLowerCase()}`)
      );
      if (missingItems.length > 0) {
        await prisma.category.createMany({
          data: missingItems.map((itemName, iIdx) => ({
            name: itemName,
            slug: claimUniqueSlug(slugify(itemName), existingSlugs, subEntry.slug),
            parentId: subEntry.id,
            isActive: true,
            sortOrder: iIdx,
          })),
        });
        createdCount += missingItems.length;
      }
    }
  }

  if (createdCount > 0) {
    logger.info(
      { totalCreated: createdCount },
      "Seeded 30 Computer Hardware main categories and subcategories"
    );
  }
}

const RECOMMENDED_ATTRIBUTES: Array<{
  code: string;
  name: string;
  inputType: "TEXT" | "SELECT";
  unit?: string;
  options?: string[];
}> = [
  { code: "connector_size", name: "Connector Size", inputType: "TEXT" },
  {
    code: "connector_gender",
    name: "Connector Gender",
    inputType: "SELECT",
    options: ["Male", "Female", "Male to Male", "Male to Female", "Female to Female"],
  },
  {
    code: "material_and_plating",
    name: "Material and Plating",
    inputType: "SELECT",
    options: [
      "24K Gold-Plated Brass",
      "Nickel-Plated",
      "Copper",
      "Tin-Plated",
      "PVC / ABS",
    ],
  },
  {
    code: "colour",
    name: "Colour",
    inputType: "SELECT",
    options: ["Black", "White", "Silver", "Gold", "Red", "Blue", "Grey"],
  },
  { code: "number_of_pins", name: "Number of Pins", inputType: "TEXT" },
  {
    code: "interface_type",
    name: "Interface Type",
    inputType: "SELECT",
    options: [
      "USB Type-A",
      "USB Type-C",
      "Micro USB",
      "HDMI",
      "DisplayPort",
      "VGA",
      "RJ45",
      "SATA",
      "PCIe",
      "XLR",
      "RCA",
      "3.5mm TRS",
      "6.35mm TRS",
      "RS232",
    ],
  },
  { code: "cable_length", name: "Cable Length", inputType: "TEXT", unit: "m" },
  { code: "compatibility", name: "Compatibility", inputType: "TEXT" },
  { code: "attribute_brand", name: "Brand", inputType: "TEXT" },
  {
    code: "pack_quantity",
    name: "Pack Quantity",
    inputType: "SELECT",
    options: ["1 Piece", "2 Pieces (1 Pair)", "4 Pieces", "5 Pieces", "10 Pieces"],
  },
];

/**
 * Seeds the 10 recommended product variation attributes and links them to
 * Computer Hardware and Cables & Connectors categories.
 */
export async function ensureRecommendedProductAttributes(): Promise<void> {
  const targetCategories = await prisma.category.findMany({
    where: {
      slug: {
        in: [
          "cables-and-connectors",
          "computer-systems",
          "computer-electronic-components",
          "electronics",
        ],
      },
    },
    select: { id: true },
  });

  for (let idx = 0; idx < RECOMMENDED_ATTRIBUTES.length; idx++) {
    const def = RECOMMENDED_ATTRIBUTES[idx];
    const existing = await prisma.categoryAttribute.findUnique({
      where: { code: def.code },
      select: { id: true },
    });

    const attrId =
      existing?.id ??
      (
        await prisma.categoryAttribute.create({
          data: {
            code: def.code,
            name: def.name,
            inputType: def.inputType,
            unit: def.unit ?? null,
            isFilterable: true,
            isComparable: true,
            sortOrder: idx,
            ...(def.options && def.options.length > 0
              ? {
                  options: {
                    create: def.options.map((opt, optIdx) => ({
                      label: opt,
                      value: opt.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
                      sortOrder: optIdx,
                    })),
                  },
                }
              : {}),
          },
          select: { id: true },
        })
      ).id;

    for (const cat of targetCategories) {
      await prisma.categoryAttributeCategory.upsert({
        where: {
          attributeId_categoryId: {
            attributeId: attrId,
            categoryId: cat.id,
          },
        },
        update: {},
        create: {
          attributeId: attrId,
          categoryId: cat.id,
        },
      });
    }
  }
}

const PRODUCT_TO_NEW_CATEGORY_RULES: Array<{
  match: RegExp;
  slugs: string[];
}> = [
  {
    match: /\b3\.5\s*mm\b|\baux\b/i,
    slugs: ["cables-and-connectors", "audio-cables-and-connectors", "3-5mm-connectors"],
  },
  {
    match: /\b6\.35\s*mm\b|\b1\/4\b/i,
    slugs: ["cables-and-connectors", "audio-cables-and-connectors", "6-35mm-connectors"],
  },
  {
    match: /\bxlr\b/i,
    slugs: ["cables-and-connectors", "audio-cables-and-connectors", "xlr-connectors", "audio-and-video-hardware"],
  },
  {
    match: /\brca\b/i,
    slugs: ["cables-and-connectors", "audio-cables-and-connectors", "rca-connectors"],
  },
  {
    match: /\bbanana\b|\bspeaker\b|\bbinding post\b/i,
    slugs: [
      "cables-and-connectors",
      "audio-cables-and-connectors",
      "banana-connectors",
      "speaker-connectors",
    ],
  },
  {
    match: /\bbnc\b|\bcoaxial\b/i,
    slugs: ["cables-and-connectors", "coaxial-cables-and-connectors"],
  },
  {
    match: /\busb\b/i,
    slugs: [
      "cables-and-connectors",
      "usb-cables-and-connectors",
      "usb-3-x",
      "usb-type-a",
      "computer-accessories",
      "usb-accessories",
    ],
  },
  {
    match: /\bhdmi\b/i,
    slugs: ["cables-and-connectors", "video-cables-and-connectors", "hdmi"],
  },
  {
    match: /\brj45\b|\bethernet\b|\bcat[5678]\b/i,
    slugs: [
      "cables-and-connectors",
      "ethernet-cables-and-connectors",
      "rj45-plugs",
      "networking-hardware",
    ],
  },
  {
    match: /\bdb9\b|\brs232\b|\bserial\b/i,
    slugs: [
      "cables-and-connectors",
      "computer-communication-and-interface-hardware",
      "serial-interfaces",
      "rs232-adapters",
    ],
  },
  {
    match: /\bsplitter\b/i,
    slugs: ["cable-splitters"],
  },
  {
    match: /\bcoupler\b/i,
    slugs: ["cable-couplers"],
  },
  {
    match: /\badapt(?:e|o)r\b/i,
    slugs: ["cable-adapters"],
  },
  {
    match: /\bmicrophone\b|\bmic\b/i,
    slugs: ["audio-and-video-hardware", "audio-devices", "microphones"],
  },
  {
    match: /\bcapacitor\b/i,
    slugs: ["computer-electronic-components", "passive-components", "electrolytic-capacitors"],
  },
  {
    match: /\bled\b|\bbulb\b|\btube ?light\b/i,
    slugs: ["computer-electronic-components", "discrete-components", "leds"],
  },
  {
    match: /\bswitch\b|\bsocket\b/i,
    slugs: ["computer-electronic-components", "switching-and-protection"],
  },
  {
    match: /\bextension board\b|\bpower strip\b|\bsurge\b/i,
    slugs: ["power-supply-and-electrical-components", "power-protection", "surge-protectors"],
  },
  {
    match: /\bmultimeter\b|\btester\b|\bpliers?\b|\bscrewdriver\b|\bsoldering\b/i,
    slugs: ["computer-testing-repair-and-maintenance", "testing-equipment", "repair-tools"],
  },
];

const CH_MAPPING_DONE_KEY = "computer_hardware_product_mapping_v1";

/**
 * Links existing products into matching newly-seeded Computer Hardware
 * categories/subcategories (once per product) without removing existing links.
 */
export async function linkProductsToComputerHardwareCategories(): Promise<void> {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: CH_MAPPING_DONE_KEY },
  });
  const done = new Set<string>(
    Array.isArray(setting?.value) ? (setting.value as string[]) : []
  );

  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      categories: { select: { categoryId: true, isPrimary: true } },
    },
  });
  const pending = products.filter((p) => !done.has(p.id));
  if (pending.length === 0) return;

  const categories = await prisma.category.findMany({
    select: { id: true, slug: true },
  });
  const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const toAdd: Array<{
    productId: string;
    categoryId: string;
    isPrimary: boolean;
    sortOrder: number;
  }> = [];

  for (const product of pending) {
    const linked = new Set(product.categories.map((c) => c.categoryId));
    let hasPrimary = product.categories.some((c) => c.isPrimary);

    for (const rule of PRODUCT_TO_NEW_CATEGORY_RULES) {
      if (!rule.match.test(product.name)) continue;
      for (const slug of rule.slugs) {
        const categoryId = categoryIdBySlug.get(slug);
        if (!categoryId || linked.has(categoryId)) continue;
        linked.add(categoryId);
        toAdd.push({
          productId: product.id,
          categoryId,
          isPrimary: !hasPrimary,
          sortOrder: linked.size,
        });
        hasPrimary = true;
      }
    }
    done.add(product.id);
  }

  if (toAdd.length > 0) {
    const result = await prisma.productCategory.createMany({
      data: toAdd,
      skipDuplicates: true,
    });
    logger.info(
      { linksAdded: result.count },
      "Linked existing products to matching Computer Hardware categories"
    );
  }

  await prisma.storeSetting.upsert({
    where: { key: CH_MAPPING_DONE_KEY },
    update: { value: [...done] },
    create: {
      key: CH_MAPPING_DONE_KEY,
      value: [...done],
      group: "system",
      description: "Products mapped into Computer Hardware categories",
    },
  });
}
