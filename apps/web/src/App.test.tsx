import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type {
  ActivityDto,
  CreateActivityInput,
  EntityOption,
  ListActivitiesResponse,
  UserDto,
} from "@visit-flow/shared";
import { AppRoutes } from "./App";

const demoAdmin: UserDto = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Admin Operasional",
  email: "admin@demo.test",
  role: "ADMIN",
};

const initialActivities: ActivityDto[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    entityId: "ent-001",
    entityName: "Melati",
    entityType: "Instansi",
    region: "Jakarta Pusat",
    segment: "B2G",
    visitDate: "2026-12-14",
    status: "NOT_VISITED",
    salesId: "00000000-0000-4000-8000-000000000002",
    salesName: "Raka Pratama",
    visitedAt: null,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    entityId: "ent-002",
    entityName: "PT Cakrawala Logistik",
    entityType: "Perusahaan",
    region: "Jakarta Utara",
    segment: "B2B",
    visitDate: "2026-12-12",
    status: "VISITED",
    salesId: "00000000-0000-4000-8000-000000000003",
    salesName: "Nadia Kusuma",
    visitedAt: "2026-12-12T08:00:00.000Z",
  },
];

const entityCatalog: EntityOption[] = [
  {
    id: "ent-001",
    name: "Melati",
    type: "Instansi",
    segment: "B2G",
    region: "Jakarta Pusat",
    source: "master",
  },
  {
    id: "ent-002",
    name: "Melati",
    type: "Perusahaan",
    segment: "B2B",
    region: "Jakarta Selatan",
    source: "master",
  },
];

let currentUser: UserDto | null = demoAdmin;
let activitiesDb: ActivityDto[] = [];
let shouldFailActivitiesOnce = false;

const okEnvelope = <T,>(
  data: T,
  meta: Record<string, unknown> = {},
  message = "Permintaan berhasil diproses",
  messageCode = "OK",
) => ({
  meta: { timestamp: new Date().toISOString(), ...meta },
  data,
  message,
  messageCode,
});

const errEnvelope = (
  message: string,
  statusCode: number,
  code = "ERROR",
) => ({
  error: { code, statusCode },
  message,
  meta: { timestamp: new Date().toISOString() },
});

const server = setupServer(
  http.get("/api/auth/me", () => {
    if (!currentUser) {
      return HttpResponse.json(
        errEnvelope("Silakan login terlebih dahulu", 401, "UNAUTHORIZED"),
        { status: 401 },
      );
    }
    return HttpResponse.json(okEnvelope({ user: currentUser }));
  }),

  http.post("/api/auth/login", async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };
    if (body.email === "admin@demo.test" && body.password === "demo1234") {
      currentUser = demoAdmin;
      return HttpResponse.json(okEnvelope({ user: demoAdmin }));
    }
    return HttpResponse.json(
      errEnvelope("Email atau password salah", 401, "UNAUTHORIZED"),
      { status: 401 },
    );
  }),

  http.get("/api/users/sales", () => {
    return HttpResponse.json(
      okEnvelope([
        {
          id: "00000000-0000-4000-8000-000000000002",
          name: "Raka Pratama",
          email: "sales1@demo.test",
        },
        {
          id: "00000000-0000-4000-8000-000000000003",
          name: "Nadia Kusuma",
          email: "sales2@demo.test",
        },
      ]),
    );
  }),

  http.post("/api/entities", async ({ request }) => {
    const body = (await request.json()) as {
      name: string;
      type: string;
      segment: "B2G" | "B2B";
      region: string;
    };
    const created: EntityOption = {
      id: `ent-00${entityCatalog.length + 1}`,
      name: body.name,
      type: body.type,
      segment: body.segment,
      region: body.region,
      source: "master",
    };
    entityCatalog.push(created);
    return HttpResponse.json(okEnvelope(created, {}, "Data berhasil dibuat", "CREATED"), {
      status: 201,
    });
  }),

  http.get("/api/entities", ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    const filtered = entityCatalog.filter(
      (e) => !search || e.name.toLowerCase().includes(search),
    );
    return HttpResponse.json(okEnvelope(filtered));
  }),

  http.get("/api/activities/stats", () => {
    return HttpResponse.json(
      okEnvelope({
        byMonth: [{ month: "2026-12", visited: 1, notVisited: 1, total: 2 }],
        bySegment: [
          { segment: "B2G", visited: 0, notVisited: 1, total: 1 },
          { segment: "B2B", visited: 1, notVisited: 0, total: 1 },
        ],
        topEntities: [
          {
            entityName: "Melati",
            entityType: "Instansi",
            visited: 0,
            notVisited: 1,
            total: 1,
          },
        ],
      }),
    );
  }),

  http.get("/api/activities", ({ request }) => {
    if (shouldFailActivitiesOnce) {
      shouldFailActivitiesOnce = false;
      return HttpResponse.json(
        errEnvelope("Database sedang sibuk", 500, "INTERNAL_SERVER_ERROR"),
        { status: 500 },
      );
    }

    const url = new URL(request.url);
    const segment = url.searchParams.get("segment");
    const status = url.searchParams.get("status");
    const search = (url.searchParams.get("search") ?? "").toLowerCase();

    const filtered = activitiesDb.filter((item) => {
      if (segment && item.segment !== segment) return false;
      if (status && item.status !== status) return false;
      if (search && !item.entityName.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    const visited = filtered.filter((a) => a.status === "VISITED").length;
    const page = Number(url.searchParams.get("page") ?? "1");
    const limit = Number(url.searchParams.get("limit") ?? "10");
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return HttpResponse.json(
      okEnvelope(paged, {
        summary: {
          total: filtered.length,
          visited,
          notVisited: filtered.length - visited,
        },
        pagination: {
          page,
          limit,
          total: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
        },
      }),
    );
  }),

  http.post("/api/activities", async ({ request }) => {
    const body = (await request.json()) as CreateActivityInput;
    const entity = entityCatalog.find((e) => e.id === body.entityId);
    if (!entity) {
      return HttpResponse.json(
        errEnvelope("Entitas tidak ditemukan", 404, "NOT_FOUND"),
        { status: 404 },
      );
    }
    const created: ActivityDto = {
      id: `11111111-1111-4111-8111-1111111111${activitiesDb.length + 10}`,
      entityId: entity.id,
      entityName: entity.name,
      entityType: entity.type,
      region: entity.region,
      segment: entity.segment,
      visitDate: body.visitDate,
      status: "NOT_VISITED",
      salesId: demoAdmin.id,
      salesName: demoAdmin.name,
      visitedAt: null,
    };
    activitiesDb = [created, ...activitiesDb];
    return HttpResponse.json(okEnvelope(created, {}, "Data berhasil dibuat", "CREATED"), {
      status: 201,
    });
  }),

  http.patch("/api/activities/:id", async ({ params, request }) => {
    const body = (await request.json()) as { status: ActivityDto["status"] };
    const idx = activitiesDb.findIndex((a) => a.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        errEnvelope("Aktivitas tidak ditemukan", 404, "NOT_FOUND"),
        { status: 404 },
      );
    }
    activitiesDb[idx] = {
      ...activitiesDb[idx],
      status: body.status,
      visitedAt: body.status === "VISITED" ? new Date().toISOString() : null,
    };
    return HttpResponse.json(okEnvelope(activitiesDb[idx]));
  }),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  currentUser = demoAdmin;
  activitiesDb = [...initialActivities];
  shouldFailActivitiesOnce = false;
});

function renderApp(initialEntry = "/") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Visit Flow UI", () => {
  it("mengarahkan ke /login saat belum terautentikasi dan memvalidasi form login", async () => {
    currentUser = null;
    const user = userEvent.setup();

    renderApp("/");

    expect(
      await screen.findByText("Masuk ke Akun"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Masuk" }));
    expect(await screen.findByText("Email wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Password wajib diisi")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Admin" }));
    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aktivitas" })).toBeInTheDocument();
  });

  it("menampilkan ringkasan API, kolom Sales, dan dapat toggle status kunjungan", async () => {
    const user = userEvent.setup();
    renderApp("/activities");

    expect(await screen.findByText("Melati")).toBeInTheDocument();
    expect(screen.getByText("Raka Pratama")).toBeInTheDocument();
    expect(screen.getByText("Nadia Kusuma")).toBeInTheDocument();
    expect(screen.getAllByText("2").length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", {
        name: "Tandai Melati sudah dikunjungi",
      }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Ubah Melati menjadi belum dikunjungi",
        }),
      ).toBeInTheDocument();
    });
  });

  it("menampilkan error state dengan tombol Coba lagi yang berfungsi", async () => {
    shouldFailActivitiesOnce = true;
    const user = userEvent.setup();

    renderApp("/activities");

    expect(
      await screen.findByText("Gagal memuat daftar kunjungan"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Coba lagi" }));

    expect(await screen.findByText("Melati")).toBeInTheDocument();
  });

  it("menampilkan empty state untuk filter kosong dan tombol Reset filter memulihkan data", async () => {
    const user = userEvent.setup();
    renderApp("/activities?search=TidakAdaEntitas");

    expect(
      await screen.findByText("Tidak ada kunjungan untuk filter ini"),
    ).toBeInTheDocument();

    const resetButtons = screen.getAllByRole("button", {
      name: "Reset filter",
    });
    await user.click(resetButtons[resetButtons.length - 1]);

    expect(await screen.findByText("Melati")).toBeInTheDocument();
  });

  it("memvalidasi form Tambah Rencana dan menyimpan rencana baru dari pilihan entitas", async () => {
    const user = userEvent.setup();
    renderApp("/activities");

    await screen.findByText("Melati");

    await user.click(screen.getByRole("button", { name: "Tambah Rencana" }));
    expect(
      await screen.findByRole("heading", { name: "Tambah Rencana Kunjungan" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Simpan Rencana" }));
    expect(await screen.findByText("Entitas wajib dipilih")).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: /Entitas Tujuan/i }));
    const option = await screen.findByText("Melati (Perusahaan)");
    await user.click(option);

    await user.click(screen.getByRole("button", { name: "Simpan Rencana" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Tambah Rencana Kunjungan" }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText("Jakarta Selatan")).toBeInTheDocument();
  });

  it("dapat menambah entitas baru langsung dari form Tambah Rencana dan otomatis terpilih", async () => {
    const user = userEvent.setup();
    renderApp("/activities");

    await screen.findByText("Melati");
    await user.click(screen.getByRole("button", { name: "Tambah Rencana" }));

    await user.click(screen.getByRole("button", { name: "Entitas Baru" }));
    expect(
      await screen.findByRole("heading", { name: "Tambah Entitas" }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Nama Entitas/i), "Klinik Baru");
    await user.type(screen.getByLabelText(/Wilayah/i), "Bandung");
    await user.click(screen.getByRole("button", { name: "Simpan" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Tambah Entitas" }),
      ).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Simpan Rencana" }));
    expect(await screen.findByText("Klinik Baru")).toBeInTheDocument();
  });
});
