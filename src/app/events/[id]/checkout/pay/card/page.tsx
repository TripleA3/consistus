"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Payment happens on the checkout screen itself now. */
export default function CheckoutPayRedirect() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  useEffect(() => {
    router.replace(`/events/${params.id}/checkout`);
  }, [router, params.id]);

  return null;
}
