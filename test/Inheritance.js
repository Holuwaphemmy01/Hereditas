const {
  time,
  loadFixture,
} = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");
const { expect } = require("chai");

describe("Inheritance", function () {
  async function deployInheritanceFixture() {
    const [owner, heir, otherAccount] = await ethers.getSigners();
    const Inheritance = await ethers.getContractFactory("Inheritance");
    const inheritance = await Inheritance.deploy();
    return { inheritance, owner, heir, otherAccount };
  }

  async function deployAndCreateVaultFixture() {
    const { inheritance, owner, heir, otherAccount } = await deployInheritanceFixture();
    const heartbeatTimeout = 3 * 24 * 60 * 60; // 3 days (must be > 48h)
    await inheritance.createVault(heir.address, heartbeatTimeout);
    return { inheritance, owner, heir, otherAccount, heartbeatTimeout };
  }

  describe("Vault Creation", function () {
    it("Should create a vault successfully", async function () {
      const { inheritance, owner, heir } = await loadFixture(deployInheritanceFixture);
      const heartbeatTimeout = 30 * 24 * 60 * 60; // 30 days

      await expect(inheritance.createVault(heir.address, heartbeatTimeout))
        .to.emit(inheritance, "VaultCreated")
        .withArgs(owner.address, heir.address, heartbeatTimeout);

      const vault = await inheritance.vaults(owner.address);
      expect(vault.owner).to.equal(owner.address);
      expect(vault.heir).to.equal(heir.address);
      expect(vault.heartbeatTimeout).to.equal(heartbeatTimeout);
      expect(vault.status).to.equal(0); // Active
    });

    it("Should fail if timeout is too short", async function () {
      const { inheritance, heir } = await loadFixture(deployInheritanceFixture);
      const shortTimeout = 47 * 60 * 60; // 47 hours (less than 48h veto window)

      await expect(inheritance.createVault(heir.address, shortTimeout)).to.be.revertedWith(
        "Timeout too short"
      );
    });
  });

  describe("Heartbeat", function () {
    it("Should update lastHeartbeat on ping", async function () {
      const { inheritance, owner, heir } = await loadFixture(deployInheritanceFixture);
      const heartbeatTimeout = 30 * 24 * 60 * 60;
      await inheritance.createVault(heir.address, heartbeatTimeout);

      const tx = await inheritance.ping();
      const receipt = await tx.wait();
      const blockTimestamp = (await ethers.provider.getBlock(receipt.blockNumber)).timestamp;

      const vault = await inheritance.vaults(owner.address);
      expect(vault.lastHeartbeat).to.equal(blockTimestamp);
    });
  });

  describe("Claim Logic", function () {
    it("Should fail if heir tries to start claim too early", async function () {
      const { inheritance, owner, heir } = await loadFixture(deployAndCreateVaultFixture);
      
      await expect(inheritance.connect(heir).startClaim(owner.address)).to.be.revertedWith(
        "Heartbeat not expired"
      );
    });

    it("Should allow heir to start claim after timeout", async function () {
      const { inheritance, owner, heir, heartbeatTimeout } = await loadFixture(deployAndCreateVaultFixture);
      
      await time.increase(heartbeatTimeout + 1);

      await expect(inheritance.connect(heir).startClaim(owner.address))
        .to.emit(inheritance, "ClaimStarted");
      
      const vault = await inheritance.vaults(owner.address);
      expect(vault.status).to.equal(1); // Claiming
    });

    it("Should fail if heir tries to finalize claim during veto window", async function () {
      const { inheritance, owner, heir, heartbeatTimeout } = await loadFixture(deployAndCreateVaultFixture);
      
      await time.increase(heartbeatTimeout + 1);
      await inheritance.connect(heir).startClaim(owner.address);

      await expect(inheritance.connect(heir).claim(owner.address)).to.be.revertedWith(
        "Veto window active"
      );
    });

    it("Should allow heir to finalize claim after veto window", async function () {
      const { inheritance, owner, heir, heartbeatTimeout } = await loadFixture(deployAndCreateVaultFixture);
      
      // Deposit some ETH
      const depositAmount = ethers.parseEther("1.0");
      await inheritance.depositETH({ value: depositAmount });

      await time.increase(heartbeatTimeout + 1);
      await inheritance.connect(heir).startClaim(owner.address);

      await time.increase(48 * 60 * 60 + 1); // 48h + 1s

      const initialHeirBalance = await ethers.provider.getBalance(heir.address);

      await expect(inheritance.connect(heir).claim(owner.address))
        .to.emit(inheritance, "Claimed");
      
      const vault = await inheritance.vaults(owner.address);
      expect(vault.status).to.equal(2); // Claimed

      const finalHeirBalance = await ethers.provider.getBalance(heir.address);
      expect(finalHeirBalance).to.be.gt(initialHeirBalance); 
    });
  });

  describe("Veto Logic", function () {
    it("Should allow owner to veto (ping) during claim window", async function () {
      const { inheritance, owner, heir, heartbeatTimeout } = await loadFixture(deployAndCreateVaultFixture);

      await time.increase(heartbeatTimeout + 1);
      await inheritance.connect(heir).startClaim(owner.address);

      // Owner pings
      await expect(inheritance.ping())
        .to.emit(inheritance, "ClaimCancelled");

      const vault = await inheritance.vaults(owner.address);
      expect(vault.status).to.equal(0); // Active
      expect(vault.claimStartTime).to.equal(0);
    });
  });
});
