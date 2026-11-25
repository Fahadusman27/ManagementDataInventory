import StockBarangPage from "./StockBarangPage";

export default function SparepartsPage() {
  return (
    <StockBarangPage
      title="Suku Cadang"
      tipe="S"
      defaultUnit="unit"
      showTop5={false}
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}

