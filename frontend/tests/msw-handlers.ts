import { http } from "msw";

export function handlerKeputusan(
  keputusan: "setujui" | "tolak",
  balas: (request: Request) => Response | Promise<Response>,
) {
  return http.post(`*/api/aksi/aksi-uji/${keputusan}`, ({ request }) => balas(request));
}
