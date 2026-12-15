// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title Credential
 * @notice 链溯 ChainTrace 凭证合约：为溯源批次签发不可篡改的链上凭证，
 *         并把存证联盟链的区块哈希锚定到本合约，实现「业务链 + 凭证链」双链互证。
 */
contract Credential {
    address public admin;
    uint256 public totalIssued;
    uint256 public totalAnchored;

    struct CredentialData {
        bytes32 traceHash;   // 溯源指纹 = keccak256(suyuanMa, 存证链最新区块哈希)
        string suyuanMa;     // 溯源码
        string role;         // 签发角色
        address issuer;      // 签发账户（业务后端）
        uint256 issuedAt;    // 签发时间
        bool revoked;        // 是否已撤销
    }

    mapping(uint256 => CredentialData) private _credentials;
    mapping(bytes32 => uint256[]) private _byTrace;
    mapping(uint256 => bytes32) public anchors; // 存证链区块高度 => 区块哈希
    mapping(uint256 => uint256) public anchoredAt;

    event CredentialIssued(uint256 indexed id, bytes32 indexed traceHash, string suyuanMa, string role, address indexed issuer, uint256 issuedAt);
    event CredentialRevoked(uint256 indexed id, uint256 revokedAt);
    event BlockAnchored(uint256 indexed blockIndex, bytes32 blockHash, uint256 anchoredAt);

    modifier onlyAdmin() {
        require(msg.sender == admin, "only admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /**
     * 计算溯源指纹：与业务后端使用同一算法（abi.encodePacked(string, bytes32)）
     */
    function computeTraceHash(string calldata suyuanMa, bytes32 blockHash) external pure returns (bytes32) {
        return keccak256(abi.encodePacked(suyuanMa, blockHash));
    }

    /**
     * 签发凭证
     */
    function issue(bytes32 traceHash, string calldata suyuanMa, string calldata role) external onlyAdmin returns (uint256 id) {
        require(traceHash != bytes32(0), "empty trace hash");
        require(bytes(suyuanMa).length > 0, "empty suyuanMa");

        id = ++totalIssued;
        _credentials[id] = CredentialData({
            traceHash: traceHash,
            suyuanMa: suyuanMa,
            role: role,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revoked: false
        });
        _byTrace[traceHash].push(id);

        emit CredentialIssued(id, traceHash, suyuanMa, role, msg.sender, block.timestamp);
    }

    /**
     * 撤销凭证
     */
    function revoke(uint256 id) external onlyAdmin {
        require(id > 0 && id <= totalIssued, "credential not found");
        require(!_credentials[id].revoked, "already revoked");
        _credentials[id].revoked = true;
        emit CredentialRevoked(id, block.timestamp);
    }

    /**
     * 按溯源指纹核验凭证是否存在
     */
    function verify(bytes32 traceHash)
        external
        view
        returns (bool exists, uint256 id, uint256 issuedAt, address issuer, bool revoked)
    {
        uint256[] storage ids = _byTrace[traceHash];
        if (ids.length == 0) {
            return (false, 0, 0, address(0), false);
        }
        id = ids[ids.length - 1];
        CredentialData storage data = _credentials[id];
        return (true, id, data.issuedAt, data.issuer, data.revoked);
    }

    /**
     * 读取单张凭证详情
     */
    function credential(uint256 id) external view returns (CredentialData memory) {
        require(id > 0 && id <= totalIssued, "credential not found");
        return _credentials[id];
    }

    /**
     * 某个溯源指纹下的全部凭证编号
     */
    function credentialsByTrace(bytes32 traceHash) external view returns (uint256[] memory) {
        return _byTrace[traceHash];
    }

    /**
     * 把存证联盟链的区块哈希锚定到本合约
     */
    function anchor(uint256 blockIndex, bytes32 blockHash) external onlyAdmin {
        require(blockHash != bytes32(0), "empty block hash");
        require(anchors[blockIndex] == bytes32(0), "already anchored");
        anchors[blockIndex] = blockHash;
        anchoredAt[blockIndex] = block.timestamp;
        totalAnchored += 1;
        emit BlockAnchored(blockIndex, blockHash, block.timestamp);
    }

    /**
     * 校验某个区块高度的锚定是否与给定哈希一致
     */
    function verifyAnchor(uint256 blockIndex, bytes32 blockHash) external view returns (bool matched, bytes32 anchoredHash, uint256 anchoredTime) {
        anchoredHash = anchors[blockIndex];
        anchoredTime = anchoredAt[blockIndex];
        matched = anchoredHash != bytes32(0) && anchoredHash == blockHash;
    }
}
