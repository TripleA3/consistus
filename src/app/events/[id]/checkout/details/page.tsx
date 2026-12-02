"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** The design keeps checkout on one screen; this step folded into it. */
export default function CheckoutStepRedirect() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  useEffect(() => {
    router.replace(`/events/${params.id}/checkout`);
  }, [router, params.id]);

  return null;
}
