import { EmailUtil } from '@/utils';
import { CustomerSupportDTO } from './dto';

class CustomerSupportService {
  async sendSupportMessage(data: CustomerSupportDTO): Promise<void> {
    await EmailUtil.sendCustomerSupportEmail(data.name, data.email, data.message);
  }
}

export const customerSupportService = new CustomerSupportService();
