import StockBarangPage from "./StockBarangPage";

export default function GeneralMaterialPage() {
  return (
    <StockBarangPage
      title="General Material"
      tipe="A"
      defaultUnit="ton"
      showTop5={true}       // Top 5 by Group (mengganti daily trend di requirement)
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}