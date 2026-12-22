import trim from "lodash/trim";
import { z } from "zod";
import { EQUIPMENT_STATUS_VALUES } from "@/types/equipment";

export const equipmentStatusSchema = z.enum(EQUIPMENT_STATUS_VALUES);

export const equipmentSortBySchema = z.enum([
  "name",
  "createdAt",
  "updatedAt",
  "status",
  "pinned",
]);

export const sortOrderSchema = z.enum(["asc", "desc"]);

export const equipmentIdSchema = z.object({
  id: z.uuid("Invalid equipment ID"),
});

export const equipmentPinSchema = z.object({
  equipmentId: z.uuid("Invalid equipment ID"),
});

export const listPinnedEquipmentSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(200).default(10),
  search: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => (value && trim(value) !== "" ? value : undefined)),
  sortBy: equipmentSortBySchema.default("updatedAt"),
  sortOrder: sortOrderSchema.default("desc"),
});

const optionalDescriptionSchema = z
  .string()
  .trim()
  .max(1000, "Description must be at most 1000 characters")
  .transform((value) => (trim(value) === "" ? null : value))
  .nullable()
  .optional();

const optionalAssigneeSchema = z
  .union([z.uuid("Invalid employee ID"), z.literal(""), z.null()])
  .transform((value) => (!value ? null : value))
  .optional();

export const createEquipmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Equipment name must be at least 2 characters")
    .max(120, "Equipment name must be at most 120 characters"),
  description: optionalDescriptionSchema,
  status: equipmentStatusSchema.default("AVAILABLE"),
  categoryId: z.uuid("Please select a valid category"),
  assignedToId: optionalAssigneeSchema,
});

export const updateEquipmentSchema = z
  .object({
    id: z.uuid("Invalid equipment ID"),
    name: z
      .string()
      .trim()
      .min(2, "Equipment name must be at least 2 characters")
      .max(120, "Equipment name must be at most 120 characters")
      .optional(),
    description: optionalDescriptionSchema,
    status: equipmentStatusSchema.optional(),
    categoryId: z.uuid("Please select a valid category").optional(),
    assignedToId: optionalAssigneeSchema,
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.status !== undefined ||
      data.categoryId !== undefined ||
      data.assignedToId !== undefined,
    { message: "Provide at least one field to update" },
  );

export const listEquipmentSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(200).default(10),
  search: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => (value && trim(value) !== "" ? value : undefined)),
  status: equipmentStatusSchema.optional(),
  categoryId: z.uuid().optional(),
  subcategoryId: z.uuid().optional(),
  assignedToId: z
    .union([z.uuid(), z.literal("unassigned")])
    .optional(),
  onlyMine: z.boolean().optional(),
  sortBy: equipmentSortBySchema.default("updatedAt"),
  sortOrder: sortOrderSchema.default("desc"),
});

export const equipmentStatsInputSchema = z
  .object({
    onlyMine: z.boolean().optional(),
  })
  .optional();

export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;
export type UpdateEquipmentInput = z.infer<typeof updateEquipmentSchema>;
export type ListEquipmentInput = z.infer<typeof listEquipmentSchema>;

