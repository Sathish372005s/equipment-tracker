import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { EquipmentStatus, PrismaClient } from "@prisma/client";

interface SeedCategory {
  name: string;
  description: string;
  children?: { name: string; description: string }[];
}

interface SeedEquipment {
  name: string;
  description: string;
  status: EquipmentStatus;
  categoryName: string;
  assignToExisting?: boolean;
}

const INITIAL_CATEGORIES: SeedCategory[] = [
  {
    name: "Production",
    description: "Core ROV production, fabrication, and QA assets.",
    children: [
      {
        name: "Machinery",
        description: "CNC, lathe, and heavy fabrication machinery.",
      },
      {
        name: "Manufacturing Tools",
        description: "Assembly rigs, torque drivers, and shop tools.",
      },
      {
        name: "Quality Control Equipment",
        description: "Pressure chambers, calibration benches, and inspection tools.",
      },
    ],
  },
  {
    name: "Plumbing",
    description: "Hydraulic, waterproofing, and fluid testing equipment.",
    children: [
      {
        name: "Hand Tools",
        description: "Wrenches, cutters, flaring, and pipe fitting tools.",
      },
      {
        name: "Pipe Testing Equipment",
        description: "Hydrostatic pumps, leak detectors, and pressure gauges.",
      },
    ],
  },
  {
    name: "Electrical",
    description: "Power systems, wiring, diagnostics, and electronics tools.",
    children: [
      {
        name: "Measuring Instruments",
        description: "Oscilloscopes, multimeters, insulation and LCR testers.",
      },
      {
        name: "Electrical Tools",
        description: "Soldering stations, crimpers, strippers, and power supplies.",
      },
    ],
  },
  {
    name: "IT",
    description: "Workstations, networking gear, laptops, and field tablets.",
  },
  {
    name: "Safety",
    description: "PPE, marine safety kits, gas detectors, and emergency gear.",
  },
];

const INITIAL_EQUIPMENT: SeedEquipment[] = [
  // Production -> Machinery (6)
  { name: "Haas Mini Mill CNC", description: "3-axis CNC vertical machining center for aluminum thruster housings.", status: "IN_USE", categoryName: "Machinery", assignToExisting: true },
  { name: "Precision Benchtop Lathe PL-400", description: "Manual lathe for machining stainless shafts and O-ring grooves.", status: "AVAILABLE", categoryName: "Machinery" },
  { name: "Fiber Laser Cutter FL-1500", description: "Sheet metal cutter for ROV buoyancy frames and skid plates.", status: "IN_USE", categoryName: "Machinery", assignToExisting: true },
  { name: "Hydraulic Press Brake 40T", description: "40-ton brake for bending marine-grade aluminum brackets.", status: "AVAILABLE", categoryName: "Machinery" },
  { name: "Vertical Band Saw VBS-280", description: "Variable-speed saw for cutting titanium and HDPE stock.", status: "MAINTENANCE", categoryName: "Machinery" },
  { name: "Legacy Drill Press DP-90", description: "Older belt-driven drill press awaiting decommissioning.", status: "RETIRED", categoryName: "Machinery" },

  // Production -> Manufacturing Tools (6)
  { name: "Digital Torque Wrench TW-85", description: "Calibrated torque wrench (10–85 Nm) for hull bolt assembly.", status: "AVAILABLE", categoryName: "Manufacturing Tools", assignToExisting: true },
  { name: "Cordless Rivet Gun RV-18", description: "18V brushless blind rivet tool for panel fabrication.", status: "IN_USE", categoryName: "Manufacturing Tools" },
  { name: "Pneumatic Die Grinder DG-20", description: "High-speed grinder for deburring machined thruster shrouds.", status: "AVAILABLE", categoryName: "Manufacturing Tools" },
  { name: "ROV Chassis Assembly Jig A1", description: "Custom aluminum fixture for TUNA ROV frame alignment.", status: "IN_USE", categoryName: "Manufacturing Tools", assignToExisting: true },
  { name: "Epoxy Potting Dispenser EP-300", description: "Dual-cartridge dispenser for waterproof connector potting.", status: "MAINTENANCE", categoryName: "Manufacturing Tools" },
  { name: "Manual Arbor Press AP-2", description: "2-ton press for bearing insertion on motor hubs.", status: "AVAILABLE", categoryName: "Manufacturing Tools" },

  // Production -> Quality Control Equipment (6)
  { name: "Hyperbaric Pressure Chamber 300m", description: "Test chamber rated to 30 bar for ROV depth qualification.", status: "IN_USE", categoryName: "Quality Control Equipment", assignToExisting: true },
  { name: "Mitutoyo Digital Caliper 300mm", description: "IP67 coolant-proof caliper for tight-tolerance inspection.", status: "AVAILABLE", categoryName: "Quality Control Equipment" },
  { name: "Outside Micrometer Set 0–100mm", description: "Four-piece micrometer kit with calibration standards.", status: "AVAILABLE", categoryName: "Quality Control Equipment" },
  { name: "Thruster Thrust Test Bench", description: "Water tank rig with load cell for bollard pull measurement.", status: "MAINTENANCE", categoryName: "Quality Control Equipment" },
  { name: "Surface Roughness Tester SR-100", description: "Portable stylus profilometer for O-ring sealing faces.", status: "AVAILABLE", categoryName: "Quality Control Equipment" },
  { name: "Optical Inspection Microscope", description: "Stereo zoom microscope for PCB solder joint QA.", status: "IN_USE", categoryName: "Quality Control Equipment", assignToExisting: true },

  // Plumbing -> Hand Tools (5)
  { name: "Adjustable Pipe Wrench 14in", description: "Heavy-duty steel wrench for hydraulic manifold fittings.", status: "AVAILABLE", categoryName: "Hand Tools" },
  { name: "Ratcheting Tubing Cutter TC-42", description: "Clean-cut tube cutter for polyurethane tether hoses.", status: "AVAILABLE", categoryName: "Hand Tools" },
  { name: "Stainless Flaring Tool Kit", description: "45-degree eccentric flaring kit for hydraulic lines.", status: "IN_USE", categoryName: "Hand Tools", assignToExisting: true },
  { name: "Hex Key Metric Set (1.5–10mm)", description: "Ball-end stainless Allen key set for wet-bay assembly.", status: "AVAILABLE", categoryName: "Hand Tools" },
  { name: "O-Ring Pick & Seal Puller Set", description: "Non-marring brass picks for subsea housing seals.", status: "RETIRED", categoryName: "Hand Tools" },

  // Plumbing -> Pipe Testing Equipment (5)
  { name: "Hydrostatic Test Pump HP-50", description: "Hand-operated 50 bar pump for housing pressure verification.", status: "IN_USE", categoryName: "Pipe Testing Equipment", assignToExisting: true },
  { name: "Digital Pressure Gauge DP-500", description: "0.1% accuracy reference gauge with USB data logging.", status: "AVAILABLE", categoryName: "Pipe Testing Equipment" },
  { name: "Ultrasonic Leak Detector UL-2", description: "Detects micro-leaks in vacuum-sealed electronics enclosures.", status: "AVAILABLE", categoryName: "Pipe Testing Equipment" },
  { name: "Vacuum Leak Test Kit VL-100", description: "Hand vacuum pump with gauge for pre-dive hull checks.", status: "MAINTENANCE", categoryName: "Pipe Testing Equipment" },
  { name: "Flow Meter Calibration Manifold", description: "Inline flow sensor rig for thruster cooling loops.", status: "AVAILABLE", categoryName: "Pipe Testing Equipment" },

  // Electrical -> Measuring Instruments (6)
  { name: "Keysight Digital Oscilloscope 100MHz", description: "4-channel oscilloscope for motor controller PWM debugging.", status: "IN_USE", categoryName: "Measuring Instruments", assignToExisting: true },
  { name: "Fluke 87V Industrial Multimeter", description: "True-RMS multimeter for field and lab diagnostics.", status: "AVAILABLE", categoryName: "Measuring Instruments", assignToExisting: true },
  { name: "Megger Insulation Tester MIT400", description: "Checks tether and thruster winding insulation resistance.", status: "AVAILABLE", categoryName: "Measuring Instruments" },
  { name: "Thermal Imaging Camera TI-240", description: "Detects hotspots on ESC boards and power distribution units.", status: "IN_USE", categoryName: "Measuring Instruments" },
  { name: "LCR Impedance Meter LM-90", description: "Measures inductance and capacitance of sonar coils.", status: "MAINTENANCE", categoryName: "Measuring Instruments" },
  { name: "Clamp Meter CM-600A", description: "AC/DC current clamp meter for battery pack load testing.", status: "AVAILABLE", categoryName: "Measuring Instruments" },

  // Electrical -> Electrical Tools (6)
  { name: "Hakko FX-888D Soldering Station", description: "ESD-safe temperature-controlled station for PCB rework.", status: "IN_USE", categoryName: "Electrical Tools", assignToExisting: true },
  { name: "Programmable DC Power Supply 60V/20A", description: "Benchtop supply for ROV power tether simulation.", status: "AVAILABLE", categoryName: "Electrical Tools" },
  { name: "Hydraulic Cable Crimper HC-300", description: "Hexagonal die crimper for high-current power lugs.", status: "AVAILABLE", categoryName: "Electrical Tools" },
  { name: "Hot Air Rework Station HA-858", description: "SMD hot air gun for QFN and regulator replacement.", status: "MAINTENANCE", categoryName: "Electrical Tools" },
  { name: "Automatic Wire Stripper WS-22", description: "Precision stripper for silicone-insulated tether leads.", status: "AVAILABLE", categoryName: "Electrical Tools" },
  { name: "Bench Power Supply BPS-30V (Old)", description: "Legacy linear supply replaced by programmable units.", status: "RETIRED", categoryName: "Electrical Tools" },

  // IT (5)
  { name: "Dell Precision CAD Workstation", description: "64GB RAM workstation running SolidWorks and ANSYS simulations.", status: "IN_USE", categoryName: "IT", assignToExisting: true },
  { name: "Rugged Field Tablet RT-10", description: "IP68 sunlight-readable tablet for topside ROV control.", status: "AVAILABLE", categoryName: "IT", assignToExisting: true },
  { name: "Managed PoE Field Switch 8-Port", description: "Industrial Ethernet switch for tether topside telemetry.", status: "AVAILABLE", categoryName: "IT" },
  { name: "Backup NAS Storage Array 16TB", description: "Local RAID array for sonar logs and dive inspection videos.", status: "IN_USE", categoryName: "IT" },
  { name: "ThinkPad Field Laptop T14 (Gen 1)", description: "Decommissioned pilot laptop pending secure disk wipe.", status: "RETIRED", categoryName: "IT" },

  // Safety (5)
  { name: "Multi-Gas Detector GX-3R", description: "4-gas confined space monitor for dam and tank inspections.", status: "AVAILABLE", categoryName: "Safety", assignToExisting: true },
  { name: "Marine Life Jacket Kit (Set of 6)", description: "ISO-certified inflatable PFDs for offshore trial crews.", status: "IN_USE", categoryName: "Safety" },
  { name: "Class-D Fire Extinguisher 6kg", description: "Dry powder extinguisher positioned in Li-ion battery lab.", status: "AVAILABLE", categoryName: "Safety" },
  { name: "Lockout/Tagout Safety Station", description: "Padlocks, hasps, and tags for high-voltage bench servicing.", status: "AVAILABLE", categoryName: "Safety" },
  { name: "Arc Flash PPE Suit (Expired)", description: "Older PPE kit retired after annual certification expiry.", status: "RETIRED", categoryName: "Safety" },
];

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed script.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const upsertCategory = async (
  name: string,
  description: string,
  parentId: string | null,
) => {
  const existing = await prisma.equipmentCategory.findFirst({
    where: { name, parentId },
    select: { id: true },
  });

  if (existing) {
    return prisma.equipmentCategory.update({
      where: { id: existing.id },
      data: { description },
      select: { id: true, name: true },
    });
  }

  return prisma.equipmentCategory.create({
    data: { name, description, parentId },
    select: { id: true, name: true },
  });
};

const run = async () => {
  console.log("Seeding EyeROV equipment categories...");

  const categoryIdByName = new Map<string, string>();

  for (const category of INITIAL_CATEGORIES) {
    const parent = await upsertCategory(
      category.name,
      category.description,
      null,
    );
    categoryIdByName.set(parent.name, parent.id);

    for (const child of category.children ?? []) {
      const sub = await upsertCategory(
        child.name,
        child.description,
        parent.id,
      );
      categoryIdByName.set(sub.name, sub.id);
    }
  }

  const totalCategories = await prisma.equipmentCategory.count();
  console.log(`Categories ready: ${totalCategories}`);

  const creator =
    (await prisma.user.findFirst({
      where: { emailVerified: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, email: true },
    })) ??
    (await prisma.user.findFirst({
      orderBy: { createdAt: "asc" },
      select: { id: true, email: true },
    }));

  if (!creator) {
    console.log(
      "No user found yet — skipped seeding equipment records. Register a user first and re-run `npm run db:seed`.",
    );
    return;
  }

  console.log(
    `Seeding ${INITIAL_EQUIPMENT.length} equipment records (createdBy: ${creator.email})...`,
  );

  let createdCount = 0;
  for (const item of INITIAL_EQUIPMENT) {
    const categoryId = categoryIdByName.get(item.categoryName);
    if (!categoryId) {
      throw new Error(`Category not found during seed: ${item.categoryName}`);
    }

    const existing = await prisma.equipment.findFirst({
      where: { name: item.name },
      select: { id: true },
    });

    if (existing) {
      continue;
    }

    await prisma.equipment.create({
      data: {
        name: item.name,
        description: item.description,
        status: item.status,
        categoryId,
        assignedToId: item.assignToExisting ? creator.id : null,
        createdById: creator.id,
      },
    });
    createdCount += 1;
  }

  const totalEquipment = await prisma.equipment.count();
  console.log(
    `Done. Added ${createdCount} new equipment records (total in DB: ${totalEquipment}).`,
  );
};

run()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
