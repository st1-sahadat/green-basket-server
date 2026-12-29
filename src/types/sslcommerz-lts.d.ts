declare module "sslcommerz-lts" {
  export interface SSLCommerzInitResponse {
    GatewayPageURL?: string;
    status?: string;
    failedreason?: string;
    [key: string]: unknown;
  }

  export interface SSLCommerzValidationResponse {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string | number;
    currency?: string;
    bank_tran_id?: string;
    card_type?: string;
    [key: string]: unknown;
  }

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, isLive: boolean);
    init(data: Record<string, unknown>): Promise<SSLCommerzInitResponse>;
    validate(data: { val_id: string }): Promise<SSLCommerzValidationResponse>;
  }
}
