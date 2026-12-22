import { Router } from "express";
import type { Request, Response } from "express";
import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

type BuildingRow = {
  id: string;
  name: string;
  address: string;
  city: string;
  floors: number;
  created_at: Date;
};

type UnitRow = {
  id: string;
  building_id: string;
  unit_number: string;
  unit_type: string;
  floor: number;
  size_m2: string;
  bedrooms: number;
  monthly_rent: string;
  status: string;
  description: string | null;
};

// GET /api/public/buildings — public discovery feed for tenants browsing landlord properties
router.get(
  "/buildings",
  asyncHandler(async (_req: Request, res: Response) => {
    const buildingsResult = await query(
      `SELECT id, name, address, city, floors, created_at
       FROM buildings
       WHERE is_deleted = FALSE
       ORDER BY created_at DESC`
    );

    const unitsResult = await query(
      `SELECT id, building_id, unit_number, unit_type, floor, size_m2, bedrooms,
              monthly_rent, status, description
       FROM units
       WHERE is_deleted = FALSE
       ORDER BY floor ASC, unit_number ASC`
    );

    const unitsByBuilding = new Map<string, Array<Omit<UnitRow, "size_m2" | "monthly_rent"> & {
      size_m2: number;
      monthly_rent: number;
    }>>();

    for (const row of unitsResult.rows as UnitRow[]) {
      const list = unitsByBuilding.get(row.building_id) ?? [];
      list.push({
        id: row.id,
        building_id: row.building_id,
        unit_number: row.unit_number,
        unit_type: row.unit_type,
        floor: row.floor,
        size_m2: Number(row.size_m2),
        bedrooms: row.bedrooms,
        monthly_rent: Number(row.monthly_rent),
        status: row.status,
        description: row.description,
      });
      unitsByBuilding.set(row.building_id, list);
    }

    const buildings = (buildingsResult.rows as BuildingRow[]).map((building) => {
      const units = unitsByBuilding.get(building.id) ?? [];
      const vacantUnits = units.filter((u) => u.status === "vacant");
      const rentValues = (vacantUnits.length > 0 ? vacantUnits : units).map(
        (u) => u.monthly_rent
      );

      return {
        id: building.id,
        name: building.name,
        address: building.address,
        city: building.city,
        floors: building.floors,
        created_at: building.created_at,
        total_units: units.length,
        vacant_units: vacantUnits.length,
        starting_rent: rentValues.length > 0 ? Math.min(...rentValues) : null,
        units,
      };
    });

    res.status(200).json({
      success: true,
      message: "OK",
      data: { buildings },
    });
  })
);

export default router;
