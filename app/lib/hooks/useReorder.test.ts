import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const { notifyError, refresh } = vi.hoisted(() => ({
  notifyError: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/app/lib/notifications/notify", () => ({ notifyError }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ refresh }) }));

import useReorder from "./useReorder";

const items = [{ id: 1 }, { id: 2 }, { id: 3 }];

describe("useReorder", () => {
  beforeEach(() => vi.clearAllMocks());

  it("marks the first and last rows", () => {
    const { result } = renderHook(() => useReorder(items, vi.fn()));
    expect(result.current(0)).toMatchObject({ isFirst: true, isLast: false });
    expect(result.current(2)).toMatchObject({ isFirst: false, isLast: true });
  });

  it("saves the new order and refreshes", async () => {
    const persist = vi.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useReorder(items, persist));

    act(() => result.current(1).onMove(-1));

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(persist).toHaveBeenCalledWith([2, 1, 3]);
  });

  it("announces a refused save without refreshing", async () => {
    const persist = vi.fn().mockResolvedValue({ ok: false, errors: {} });
    const { result } = renderHook(() => useReorder(items, persist));

    act(() => result.current(0).onMove(1));

    await waitFor(() => expect(notifyError).toHaveBeenCalledWith("failed"));
    expect(persist).toHaveBeenCalledWith([2, 1, 3]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("announces a thrown save", async () => {
    const persist = vi.fn().mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useReorder(items, persist));

    act(() => result.current(2).onMove(-1));

    await waitFor(() => expect(notifyError).toHaveBeenCalledWith("failed"));
  });
});
