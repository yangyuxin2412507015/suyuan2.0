const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Credential 凭证合约", function () {
  async function deployFixture() {
    const [admin, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("Credential");
    const credential = await Factory.deploy();
    await credential.waitForDeployment();
    return { credential, admin, other };
  }

  it("管理员为部署账户", async function () {
    const { credential, admin } = await deployFixture();
    expect(await credential.admin()).to.equal(admin.address);
  });

  it("签发凭证后可按指纹核验", async function () {
    const { credential, admin } = await deployFixture();
    const suyuanMa = "FTP-2026-0001";
    const blockHash = ethers.keccak256(ethers.toUtf8Bytes("block-1"));
    const traceHash = await credential.computeTraceHash(suyuanMa, blockHash);

    await expect(credential.issue(traceHash, suyuanMa, "haiguan")).to.emit(credential, "CredentialIssued");

    const result = await credential.verify(traceHash);
    expect(result.exists).to.equal(true);
    expect(result.id).to.equal(1n);
    expect(result.issuer).to.equal(admin.address);
    expect(result.revoked).to.equal(false);

    const data = await credential.credential(1n);
    expect(data.suyuanMa).to.equal(suyuanMa);
    expect(data.role).to.equal("haiguan");
  });

  it("未签发的指纹核验返回不存在", async function () {
    const { credential } = await deployFixture();
    const result = await credential.verify(ethers.keccak256(ethers.toUtf8Bytes("nothing")));
    expect(result.exists).to.equal(false);
  });

  it("非管理员不能签发与撤销", async function () {
    const { credential, other } = await deployFixture();
    const traceHash = ethers.keccak256(ethers.toUtf8Bytes("x"));
    await expect(credential.connect(other).issue(traceHash, "FTP-1", "wuliu")).to.be.revertedWith("only admin");
  });

  it("撤销后核验返回已撤销，且不能重复撤销", async function () {
    const { credential } = await deployFixture();
    const traceHash = ethers.keccak256(ethers.toUtf8Bytes("revoke-me"));
    await credential.issue(traceHash, "FTP-2", "haiguan");

    await expect(credential.revoke(1n)).to.emit(credential, "CredentialRevoked");
    const result = await credential.verify(traceHash);
    expect(result.revoked).to.equal(true);

    await expect(credential.revoke(1n)).to.be.revertedWith("already revoked");
  });

  it("锚定存证链区块哈希并可校验", async function () {
    const { credential } = await deployFixture();
    const blockHash = ethers.keccak256(ethers.toUtf8Bytes("chain-block-8"));

    await expect(credential.anchor(8n, blockHash)).to.emit(credential, "BlockAnchored");
    expect(await credential.totalAnchored()).to.equal(1n);

    const matched = await credential.verifyAnchor(8n, blockHash);
    expect(matched.matched).to.equal(true);

    const tampered = await credential.verifyAnchor(8n, ethers.keccak256(ethers.toUtf8Bytes("other")));
    expect(tampered.matched).to.equal(false);

    await expect(credential.anchor(8n, blockHash)).to.be.revertedWith("already anchored");
  });
});
