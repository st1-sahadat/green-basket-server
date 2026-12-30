import { Types } from "mongoose";

export interface IBranch {
  _id: Types.ObjectId;
  branchCode: string;
  name: string;
  address: string;
  district: string;
  area: string;
  phone: string;
  /** User id of the store manager currently assigned to this store. */
  managerId?: string;
  createdAt: Date;
  updatedAt: Date;
}