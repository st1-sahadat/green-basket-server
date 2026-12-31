// sslcommerz-lts ships without TypeScript declarations. Import it untyped and
// expose a typed client from this module so the project doesn't depend on
// ambient declaration files being picked up by the build.
// @ts-ignore -- package has no bundled or @types declarations
import SSLCommerzPayment from "sslcommerz-lts";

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

export interface SSLCommerzClient {
  init(data: Record<string, unknown>): Promise<SSLCommerzInitResponse>;
  validate(data: { val_id: string }): Promise<SSLCommerzValidationResponse>;
}

type SSLCommerzConstructor = new (
  storeId: string,
  storePassword: string,
  isLive: boolean
) => SSLCommerzClient;

const TypedSSLCommerzPayment =
  SSLCommerzPayment as unknown as SSLCommerzConstructor;

export const createSSLCommerzClient = (
  storeId: string,
  storePassword: string,
  isLive: boolean
): SSLCommerzClient => new TypedSSLCommerzPayment(storeId, storePassword, isLive);
