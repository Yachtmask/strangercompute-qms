// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ComputeJobEscrow
/// @notice Starter application-level escrow for QMS Testnet. This is NOT QMS's
///         protocol-native compute marketplace, has NOT been audited, and must
///         be reviewed before deployment or use with funds.
contract ComputeJobEscrow {
    enum Status { Open, Accepted, Completed, Cancelled }

    struct Job {
        address requester;
        address provider;
        bytes32 workloadCommitment;
        uint64 minutesRequested;
        uint64 deadline;
        uint256 escrowAmount;
        Status status;
    }

    uint256 public nextJobId = 1;
    mapping(uint256 => Job) public jobs;

    event JobCreated(uint256 indexed jobId, address indexed requester, address indexed provider, bytes32 workloadCommitment, uint64 minutesRequested, uint256 escrowAmount);
    event JobAccepted(uint256 indexed jobId, address indexed provider);
    event JobCompleted(uint256 indexed jobId, address indexed provider, uint256 amountPaid);
    event JobCancelled(uint256 indexed jobId, address indexed actor, uint256 amountRefunded);

    error InvalidJob();
    error Unauthorized();
    error InvalidState();
    error InvalidTerms();
    error TransferFailed();

    function createJob(address provider, bytes32 workloadCommitment, uint64 minutesRequested)
        external payable returns (uint256 jobId)
    {
        if (provider == address(0) || provider == msg.sender || workloadCommitment == bytes32(0)
            || minutesRequested == 0 || minutesRequested > 360 || msg.value == 0) revert InvalidTerms();
        jobId = nextJobId++;
        uint64 deadline = uint64(block.timestamp + uint256(minutesRequested) * 60 + 1 hours);
        jobs[jobId] = Job(msg.sender, provider, workloadCommitment, minutesRequested, deadline, msg.value, Status.Open);
        emit JobCreated(jobId, msg.sender, provider, workloadCommitment, minutesRequested, msg.value);
    }

    function acceptJob(uint256 jobId) external {
        Job storage job = jobs[jobId];
        if (job.requester == address(0)) revert InvalidJob();
        if (msg.sender != job.provider) revert Unauthorized();
        if (job.status != Status.Open || block.timestamp >= job.deadline) revert InvalidState();
        job.status = Status.Accepted;
        emit JobAccepted(jobId, msg.sender);
    }

    /// @notice Requester confirms completion and releases the agreed escrow.
    function completeJob(uint256 jobId) external {
        Job storage job = jobs[jobId];
        if (job.requester == address(0)) revert InvalidJob();
        if (msg.sender != job.requester) revert Unauthorized();
        if (job.status != Status.Accepted) revert InvalidState();
        job.status = Status.Completed;
        uint256 amount = job.escrowAmount;
        job.escrowAmount = 0;
        (bool ok,) = payable(job.provider).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit JobCompleted(jobId, job.provider, amount);
    }

    /// @notice Requester may cancel before the provider accepts.
    function cancelBeforeAcceptance(uint256 jobId) external {
        Job storage job = jobs[jobId];
        if (job.requester == address(0)) revert InvalidJob();
        if (msg.sender != job.requester) revert Unauthorized();
        if (job.status != Status.Open) revert InvalidState();
        _refund(jobId, job, msg.sender);
    }

    /// @notice Anyone may return funds after the agreed time window has expired.
    ///         This MVP has no arbitration; parties must agree off-chain before use.
    function refundExpired(uint256 jobId) external {
        Job storage job = jobs[jobId];
        if (job.requester == address(0)) revert InvalidJob();
        if (job.status != Status.Open && job.status != Status.Accepted) revert InvalidState();
        if (block.timestamp < job.deadline) revert InvalidState();
        _refund(jobId, job, msg.sender);
    }

    function _refund(uint256 jobId, Job storage job, address actor) private {
        job.status = Status.Cancelled;
        uint256 amount = job.escrowAmount;
        job.escrowAmount = 0;
        (bool ok,) = payable(job.requester).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit JobCancelled(jobId, actor, amount);
    }
}
