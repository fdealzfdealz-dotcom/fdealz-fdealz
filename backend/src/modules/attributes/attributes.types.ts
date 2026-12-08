import type { AttributeInputType } from "@prisma/client";

export interface AttributeOptionInput {
  label: string;
  value: string;
  sortOrder?: number;
}

export interface ListAttributesQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  inputType?: AttributeInputType;
  isFilterable?: boolean;
  isComparable?: boolean;
}

export interface CreateAttributeDTO {
  name: string;
  code: string;
  inputType: AttributeInputType;
  unit?: string | null;
  isRequired?: boolean;
  isFilterable?: boolean;
  isComparable?: boolean;
  sortOrder?: number;
  categoryIds: string[];
  options?: AttributeOptionInput[];
}

export interface UpdateAttributeDTO {
  name?: string;
  code?: string;
  inputType?: AttributeInputType;
  unit?: string | null;
  isRequired?: boolean;
  isFilterable?: boolean;
  isComparable?: boolean;
  sortOrder?: number;
  categoryIds?: string[];
  options?: AttributeOptionInput[];
}

export interface AttributeValueInput {
  attributeId: string;
  value: unknown;
}
