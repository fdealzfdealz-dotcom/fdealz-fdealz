export type AttributeInputType =
  | "TEXT"
  | "NUMBER"
  | "SELECT"
  | "MULTI_SELECT"
  | "BOOLEAN"
  | "MEASUREMENT";

export interface AttributeOption {
  id?: string;
  label: string;
  value: string;
  sortOrder?: number;
}

export interface CategoryAttribute {
  id: string;
  name: string;
  code: string;
  inputType: AttributeInputType;
  unit: string | null;
  isRequired: boolean;
  isFilterable: boolean;
  isComparable: boolean;
  sortOrder: number;
  categories: Array<{
    categoryId: string;
    category: { id: string; name: string; slug: string };
  }>;
  options: AttributeOption[];
}

export interface AttributePayload {
  name: string;
  code: string;
  inputType: AttributeInputType;
  unit?: string | null;
  isRequired?: boolean;
  isFilterable?: boolean;
  isComparable?: boolean;
  sortOrder?: number;
  categoryIds: string[];
  options?: AttributeOption[];
}
