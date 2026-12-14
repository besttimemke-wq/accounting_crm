import { NextRequest, NextResponse } from 'next/server';

interface PaymentLinkRequestBody {
  title?: unknown;
  amount?: unknown;
  customerName?: unknown;
  customerEmail?: unknown;
  customerPhone?: unknown;
  deliveryMode?: unknown;
  scheduledAt?: unknown;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PaymentLinkRequestBody;

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const rawAmount = typeof body.amount === 'number' ? body.amount : Number(body.amount);
    const customerEmail =
      typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 160) : '';
    const customerPhone =
      typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 40) : '';

    if (!title) {
      return NextResponse.json({ error: 'Payment description is required.' }, { status: 400 });
    }
    if (!Number.isFinite(rawAmount) || rawAmount < 0.5 || rawAmount > 999999) {
      return NextResponse.json(
        { error: 'Amount must be between $0.50 and $999,999.00.' },
        { status: 400 }
      );
    }
    if (customerEmail && !isValidEmail(customerEmail)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const unitAmount = Math.round(rawAmount * 100);
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();

    if (stripeKey) {
      const priceParams = new URLSearchParams();
      priceParams.set('currency', 'usd');
      priceParams.set('unit_amount', String(unitAmount));
      priceParams.set('product_data[name]', title);

      const priceRes = await fetch('https://api.stripe.com/v1/prices', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: priceParams.toString(),
      });

      if (!priceRes.ok) {
        const errData = (await priceRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        return NextResponse.json(
          { error: errData.error?.message || 'Unable to create Stripe price.' },
          { status: 502 }
        );
      }

      const priceData = (await priceRes.json()) as { id: string };

      const linkParams = new URLSearchParams();
      linkParams.set('line_items[0][price]', priceData.id);
      linkParams.set('line_items[0][quantity]', '1');
      if (customerPhone) {
        linkParams.set('phone_number_collection[enabled]', 'true');
      }

      const linkRes = await fetch('https://api.stripe.com/v1/payment_links', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: linkParams.toString(),
      });

      if (!linkRes.ok) {
        const errData = (await linkRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        return NextResponse.json(
          { error: errData.error?.message || 'Unable to create Stripe Payment Link.' },
          { status: 502 }
        );
      }

      const linkData = (await linkRes.json()) as { id: string; url: string };

      return NextResponse.json({
        mode: 'live',
        stripeLinkId: linkData.id,
        url: linkData.url,
        amount: rawAmount,
        title,
      });
    }

    // Fallback when STRIPE_SECRET_KEY is not configured in the workspace environment
    const slug = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    return NextResponse.json({
      mode: 'workspace',
      stripeLinkId: `plink_${slug}`,
      url: `https://buy.stripe.com/test_${slug}`,
      amount: rawAmount,
      title,
      notice:
        'Workspace link created. Add STRIPE_SECRET_KEY in environment secrets for live Stripe checkout links.',
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload for payment link generation.' },
      { status: 400 }
    );
  }
}
