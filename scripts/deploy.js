const hre = require("hardhat");

async function main() {
  const Inheritance = await hre.ethers.getContractFactory("Inheritance");
  const inheritance = await Inheritance.deploy();

  await inheritance.waitForDeployment();

  console.log(`Inheritance deployed to ${await inheritance.getAddress()}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
