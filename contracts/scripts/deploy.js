const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * 部署凭证合约，并把地址与 ABI 写入业务后端配置
 * 用法：npx hardhat run scripts/deploy.js --network localhost
 */
async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("部署账户:", deployer.address);

  const Credential = await hre.ethers.getContractFactory("Credential");
  const credential = await Credential.deploy();
  await credential.waitForDeployment();
  const address = await credential.getAddress();
  console.log("Credential 合约地址:", address);

  const artifact = await hre.artifacts.readArtifact("Credential");
  const network = await hre.ethers.provider.getNetwork();

  const configPath = path.resolve(__dirname, "../../backend/data/hetong.json");
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(
    configPath,
    JSON.stringify(
      {
        address,
        abi: artifact.abi,
        chainId: Number(network.chainId),
        rpcUrl: hre.network.config.url || "http://127.0.0.1:8546",
        deployer: deployer.address,
        deployedAt: new Date().toISOString(),
      },
      null,
      2
    ),
    "utf8"
  );
  console.log("后端合约配置已写入:", configPath);
  console.log("========================================");
  console.log("提示：每次重启 hardhat node 后都需要重新部署");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
