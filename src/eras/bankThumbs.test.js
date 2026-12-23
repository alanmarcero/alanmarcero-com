import { bankThumb } from "./bankThumbs";

describe("bankThumb", () => {
  it("maps known synths to their archived thumbnails", () => {
    expect(bankThumb("Prophet 08 and Rev2")).toBe("/eras/img/p08.jpg");
    expect(bankThumb("Lead 3 and Rack 3")).toBe("/eras/img/nl3.jpg");
    expect(bankThumb("Virus TI and TI2, OsTIrus, Viper")).toBe(
      "/eras/img/virusti.jpg"
    );
    expect(bankThumb("SH-01A")).toBe("/eras/img/sh01a_small.jpg");
    expect(bankThumb("A6 Andromeda")).toBe("/eras/img/andysmall.jpg");
    expect(bankThumb("JP-8000, JP-8080, JE-8086, and Airwave")).toBe(
      "/eras/img/jp80x0_small.jpg"
    );
    expect(bankThumb("Slim Phatty and Little Phatty")).toBe("/eras/img/moog_small.jpg");
    expect(bankThumb("Lead 2X, Lead 2, Discovery Pro")).toBe(
      "/eras/img/nl2x_small.jpg"
    );
  });

  it("returns null when the archive has no image for the bank", () => {
    expect(bankThumb("CODEX")).toBeNull();
    expect(bankThumb("Audio Demo MIDIs")).toBeNull();
    expect(bankThumb("JP-08")).toBeNull();
    expect(bankThumb("")).toBeNull();
    expect(bankThumb(undefined)).toBeNull();
  });
});
