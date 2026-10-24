import StockBarangPage from "./StockBarangPage";

export default function FuelPage() {
  return (
    <StockBarangPage
      title="Fuel"
      tipe="R"
      defaultUnit="unit"
      showTop5={true}
      showUsagePie={false}
      showDeptUsage={true}
    />
  );
}
