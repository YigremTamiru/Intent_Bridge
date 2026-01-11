#!/usr/bin/env python3
"""
Intent Bridge Demo

Demonstrates the co-evolution of intent between human and machine
using the Intent Bridge system.
"""

import sys
sys.path.insert(0, '.')

from bridge.interface import IntentBridge
from core.intent.schema import IntentType


def main():
    print("=" * 60)
    print("Intent Bridge Demo")
    print("Co-Evolution of Intent Between Human and Machine")
    print("=" * 60)
    print()

    # Create the bridge
    bridge = IntentBridge("demo")

    # Start a session with initial intent
    print("PHASE 1: Initialize with human intent")
    print("-" * 40)

    result = bridge.new_session(
        "Build a system that helps AI agents maintain alignment with human intent throughout their operation"
    )

    print(f"Session ID: {result['session_id']}")
    print(f"Initial clarity: {result['clarity']:.1%}")
    print(f"Phase: {result['phase']}")
    print()

    # Show initial inferences
    print("Machine's initial inferences:")
    for i, inf in enumerate(result.get('inferences', [])[:3], 1):
        print(f"  {i}. {inf['natural'][:60]}...")
    print()

    # Human clarifies
    print("PHASE 2: Human clarification")
    print("-" * 40)

    clarification = bridge.human_says(
        "The key requirement is structural verification of alignment, not just statistical measures"
    )

    print(f"Clarity after clarification: {clarification['clarity']:.1%}")
    print(f"Phase: {clarification['phase']}")
    print()

    # Get pending validations
    pending = bridge.get_pending_validations()
    print(f"Pending validations: {len(pending)}")
    print()

    # Validate some inferences
    print("PHASE 3: Validating machine inferences")
    print("-" * 40)

    for i, p in enumerate(pending[:2]):
        is_valid = i == 0  # Accept first, reject second for demo
        result = bridge.validate(p['node_id'], is_valid)
        status = "Accepted" if is_valid else "Rejected"
        print(f"  {status}: {p.get('inference', 'inference')[:40]}...")

    print()

    # Synthesize
    print("PHASE 4: Synthesis")
    print("-" * 40)

    synthesis = bridge.synthesize()
    print(f"Ready for implementation: {synthesis.get('ready_for_implementation', False)}")
    print(f"Final clarity: {synthesis.get('clarity', 0):.1%}")
    print()

    # Verify against hypothetical output
    print("PHASE 5: Verification")
    print("-" * 40)

    verification = bridge.verify(
        "A structural alignment verification system that tracks intent transformation through processing layers"
    )

    print(f"Verification status: {verification['verification']['status']}")
    print(f"Intent coverage: {verification['verification']['intent_coverage']:.1%}")
    print()

    # Show current intent visualization
    print("PHASE 6: Intent Visualization")
    print("-" * 40)
    print(bridge.visualize_intent())
    print()

    # Complete session
    print("PHASE 7: Session Complete")
    print("-" * 40)

    summary = bridge.complete()
    print(f"Total evolutions: {summary['total_evolutions']}")
    print(f"Final clarity: {summary['final_clarity']:.1%}")
    print(f"Human clarifications: {summary['human_clarifications']}")
    print(f"Machine inferences: {summary['machine_inferences']}")
    print(f"Validated inferences: {summary['validated_inferences']}")
    print(f"Rejected inferences: {summary['rejected_inferences']}")
    print()

    print("=" * 60)
    print("Demo complete.")
    print()
    print("This system provides:")
    print("  - Structured intent representation")
    print("  - Transformation tracking")
    print("  - Structural alignment verification")
    print("  - Human-machine co-evolution")
    print()
    print("The missing layer for the agentic era.")
    print("=" * 60)


if __name__ == "__main__":
    main()
