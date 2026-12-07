export type InquiryType =
  | 'SELF_CONSUMPTION'
  | 'RE100'
  | 'POWER_GEN'
  | 'GOV_SUPPORT'
  | 'ETC';

export interface InquiryRequest {
  readonly so_inquiry_type?: InquiryType;
  readonly so_customer_type?: 'INDIVIDUAL' | 'CORPORATION';
  readonly so_last_month_electricity_bill?: number | null;
  readonly so_user_zip_code?: string;
  readonly so_user_address1?: string;
  readonly so_user_address2?: string;
  readonly so_business_name?: string;
  readonly so_user_name?: string;
  readonly so_password?: string;
  readonly so_user_phone?: string;
  readonly so_user_email?: string;
  readonly so_inquiry_content?: string;
}
