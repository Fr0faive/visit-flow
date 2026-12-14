import { render, screen } from "@testing-library/react";
import App from "./App";

describe("App", () => {
  it("menampilkan judul dan memakai paket shared", () => {
    render(<App />);
    expect(screen.getByText("Visit Flow")).toBeInTheDocument();
    expect(screen.getByText(/B2G, B2B/)).toBeInTheDocument();
  });
});
