import { handleSubscriptionAction } from '../_shared/subscriptionManagement.ts';

Deno.serve(request => handleSubscriptionAction(request, 'cancel'));
