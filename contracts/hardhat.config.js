require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.24",
  networks: {
    hardhat: {
      chainId: 31337,
    },
    // 本地链使用 8546，避免与其它项目的 hardhat 节点（默认 8545）冲突
    localhost: {
      url: "http://127.0.0.1:8546",
      chainId: 31337,
    },
  },
};
