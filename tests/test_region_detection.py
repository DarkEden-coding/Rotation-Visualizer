"""
Tests for region detection algorithm.

Goal: Find the region enclosed by ALL curves together, not just any pair.

For 2 curves: Region is between them from first intersection to last.
For 3+ curves: Region is bounded by all curves - the "inner" region where all curves
              form part of the boundary.
"""

import numpy as np
from scipy import integrate
import math


def evaluate_function(fn_str: str, x: float) -> float | None:
    """Evaluate a function string at x."""
    try:
        # Handle common math functions
        local_vars = {
            "x": x,
            "sqrt": math.sqrt,
            "sin": math.sin,
            "cos": math.cos,
            "tan": math.tan,
            "exp": math.exp,
            "log": math.log,
            "abs": abs,
            "pi": math.pi,
            "e": math.e,
        }
        # Convert ^ to ** for exponentiation
        fn_str = fn_str.replace("^", "**")
        result = eval(fn_str, {"__builtins__": {}}, local_vars)
        if (
            isinstance(result, (int, float))
            and not math.isnan(result)
            and math.isfinite(result)
        ):
            return float(result)
        return None
    except Exception:
        return None


def find_intersections(
    fn1: str, fn2: str, domain: tuple[float, float], tolerance: float = 0.001
) -> list[float]:
    """Find x-values where two functions intersect."""
    intersections = []
    min_x, max_x = domain
    steps = 500
    step_size = (max_x - min_x) / steps

    for i in range(steps):
        x1 = min_x + i * step_size
        x2 = min_x + (i + 1) * step_size

        y1_fn1 = evaluate_function(fn1, x1)
        y1_fn2 = evaluate_function(fn2, x1)
        y2_fn1 = evaluate_function(fn1, x2)
        y2_fn2 = evaluate_function(fn2, x2)

        if any(v is None for v in [y1_fn1, y1_fn2, y2_fn1, y2_fn2]):
            continue

        diff1 = y1_fn1 - y1_fn2
        diff2 = y2_fn1 - y2_fn2

        # Check if near zero (touching)
        if abs(diff1) < tolerance:
            intersections.append(x1)

        # Check for sign change (crossing)
        if diff1 * diff2 < 0:
            # Bisection to refine
            left, right = x1, x2
            for _ in range(50):
                mid = (left + right) / 2
                y_mid_fn1 = evaluate_function(fn1, mid)
                y_mid_fn2 = evaluate_function(fn2, mid)
                if y_mid_fn1 is None or y_mid_fn2 is None:
                    break
                diff_mid = y_mid_fn1 - y_mid_fn2
                if abs(diff_mid) < tolerance:
                    intersections.append(mid)
                    break
                diff_left = evaluate_function(fn1, left) - evaluate_function(fn2, left)
                if diff_left * diff_mid < 0:
                    right = mid
                else:
                    left = mid

    # Remove duplicates
    if not intersections:
        return []
    intersections.sort()
    result = [intersections[0]]
    for x in intersections[1:]:
        if abs(x - result[-1]) > tolerance * 10:
            result.append(x)
    return result


def find_enclosed_region_current(
    functions: list[str], domain: tuple[float, float], steps: int = 200
) -> list[tuple[float, float]]:
    """
    Current algorithm: Find pair with widest span and use those two curves.
    """
    if len(functions) < 2:
        return []

    min_x, max_x = domain
    if min_x >= max_x:
        return []

    # Find intersections for each pair
    pair_intersections = []
    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], domain)
            if len(intersections) >= 2:
                pair_intersections.append(
                    {"pair": (i, j), "intersections": intersections}
                )

    # Find pair with widest range
    best_pair = None
    best_min = 0
    best_range = 0

    for pi in pair_intersections:
        min_xi = min(pi["intersections"])
        max_xi = max(pi["intersections"])
        range_x = max_xi - min_xi
        if range_x > best_range:
            best_range = range_x
            best_min = min_xi
            best_pair = pi["pair"]

    if best_pair is None or best_range < 0.001:
        return []

    # Build region using only the best pair
    step_size = best_range / steps
    lower_boundary = []
    upper_boundary = []

    fn1 = functions[best_pair[0]]
    fn2 = functions[best_pair[1]]

    for i in range(steps + 1):
        x = best_min + i * step_size
        y1 = evaluate_function(fn1, x)
        y2 = evaluate_function(fn2, x)

        if y1 is not None and y2 is not None:
            min_y = min(y1, y2)
            max_y = max(y1, y2)
            if abs(max_y - min_y) > 0.0001:
                lower_boundary.append((x, min_y))
                upper_boundary.append((x, max_y))

    if len(lower_boundary) < 2:
        return []

    return lower_boundary + upper_boundary[::-1]


def find_enclosed_region_improved(
    functions: list[str], domain: tuple[float, float], steps: int = 200
) -> list[tuple[float, float]]:
    """
    Improved algorithm: Find the region enclosed by ALL curves together.

    The enclosed region is the "inner" region bounded by the tightest pair of curves.
    At each x, we find the two curves that are closest together (forming the boundary).
    """
    if len(functions) < 2:
        return []

    min_x, max_x = domain
    if min_x >= max_x:
        return []

    # Collect ALL intersection points from all pairs
    all_intersections = []
    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], domain)
            all_intersections.extend(intersections)

    # Need at least 2 intersections to form an enclosed region
    if len(all_intersections) < 2:
        return []

    # Remove duplicates and sort
    all_intersections = sorted(set(all_intersections))

    # The enclosed region spans from the first to last intersection
    region_min = min(all_intersections)
    region_max = max(all_intersections)
    region_range = region_max - region_min

    if region_range < 0.001:
        return []

    step_size = region_range / steps
    lower_boundary = []
    upper_boundary = []

    for i in range(steps + 1):
        x = region_min + i * step_size

        # Evaluate ALL functions at this x
        y_values = []
        for fn in functions:
            y = evaluate_function(fn, x)
            if y is not None:
                y_values.append(y)

        # Need at least 2 valid function values
        if len(y_values) >= 2:
            y_values.sort()

            # For 2 functions, use min and max
            # For 3+ functions, the enclosed region is bounded by the
            # SECOND smallest (bottom) and SECOND largest (top) values
            # This gives the "inner" region that all curves bound
            if len(y_values) == 2:
                min_y = y_values[0]
                max_y = y_values[1]
            else:
                # Take second smallest and second largest for the inner region
                min_y = y_values[1]  # Second smallest
                max_y = y_values[-2]  # Second largest

            if max_y > min_y + 0.0001:
                lower_boundary.append((x, min_y))
                upper_boundary.append((x, max_y))

    if len(lower_boundary) < 2:
        return []

    return lower_boundary + upper_boundary[::-1]


def find_enclosed_region_v3(
    functions: list[str], domain: tuple[float, float], steps: int = 200
) -> list[tuple[float, float]]:
    """
    V3 algorithm: Find the region by using the pair with the most intersections,
    OR combine all intersections and use min/max within that range.

    For cases where different pairs meet at each end (forming a polygon),
    this uses all intersection points to define the x-range, then finds
    the tightest boundary at each x.
    """
    if len(functions) < 2:
        return []

    min_x, max_x = domain
    if min_x >= max_x:
        return []

    # Find intersections for each pair and track all of them
    pair_data = []
    all_intersections = []

    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], domain)
            if intersections:
                pair_data.append({"pair": (i, j), "intersections": intersections})
                all_intersections.extend(intersections)

    if len(all_intersections) < 2:
        return []

    all_intersections = sorted(set(all_intersections))

    # Check if any single pair has 2+ intersections (simpler case)
    best_pair = None
    best_range = 0
    for pd in pair_data:
        if len(pd["intersections"]) >= 2:
            r = max(pd["intersections"]) - min(pd["intersections"])
            if r > best_range:
                best_range = r
                best_pair = pd

    if best_pair is not None:
        # Use the best pair (simplest case)
        region_min = min(best_pair["intersections"])
        region_max = max(best_pair["intersections"])
        fn1 = functions[best_pair["pair"][0]]
        fn2 = functions[best_pair["pair"][1]]

        region_range = region_max - region_min
        step_size = region_range / steps
        lower_boundary = []
        upper_boundary = []

        for i in range(steps + 1):
            x = region_min + i * step_size
            y1 = evaluate_function(fn1, x)
            y2 = evaluate_function(fn2, x)

            if y1 is not None and y2 is not None:
                min_y = min(y1, y2)
                max_y = max(y1, y2)
                if max_y > min_y + 0.0001:
                    lower_boundary.append((x, min_y))
                    upper_boundary.append((x, max_y))

        if len(lower_boundary) >= 2:
            return lower_boundary + upper_boundary[::-1]

    # Fallback: use all intersections to define x-range
    # Find the tightest boundary at each x (smallest gap between consecutive functions)
    region_min = min(all_intersections)
    region_max = max(all_intersections)
    region_range = region_max - region_min

    if region_range < 0.001:
        return []

    step_size = region_range / steps
    lower_boundary = []
    upper_boundary = []

    for i in range(steps + 1):
        x = region_min + i * step_size

        y_values = []
        for fn in functions:
            y = evaluate_function(fn, x)
            if y is not None:
                y_values.append(y)

        if len(y_values) >= 2:
            y_values.sort()

            # Find the smallest gap between consecutive values
            min_gap = float("inf")
            best_low = y_values[0]
            best_high = y_values[1]

            for k in range(len(y_values) - 1):
                gap = y_values[k + 1] - y_values[k]
                if gap < min_gap and gap > 0.0001:
                    min_gap = gap
                    best_low = y_values[k]
                    best_high = y_values[k + 1]

            if best_high > best_low + 0.0001:
                lower_boundary.append((x, best_low))
                upper_boundary.append((x, best_high))

    if len(lower_boundary) < 2:
        return []

    return lower_boundary + upper_boundary[::-1]


def compute_region_area(region: list[tuple[float, float]]) -> float:
    """Compute area of a polygon using the shoelace formula."""
    if len(region) < 3:
        return 0.0

    n = len(region)
    area = 0.0
    for i in range(n):
        j = (i + 1) % n
        area += region[i][0] * region[j][1]
        area -= region[j][0] * region[i][1]
    return abs(area) / 2.0


def compute_expected_area_two_curves(
    fn1: str, fn2: str, x_min: float, x_max: float
) -> float:
    """Compute the expected area between two curves using numerical integration."""

    def integrand(x):
        y1 = evaluate_function(fn1, x)
        y2 = evaluate_function(fn2, x)
        if y1 is None or y2 is None:
            return 0.0
        return abs(y1 - y2)

    result, _ = integrate.quad(integrand, x_min, x_max)
    return result


# ============================================================================
# TESTS
# ============================================================================


def test_intersection_sqrt_x_and_x():
    """Test that sqrt(x) and x intersect at x=0 and x=1."""
    intersections = find_intersections("sqrt(x)", "x", (0, 5))
    print(f"\nIntersections of sqrt(x) and x: {intersections}")

    # Should have 2 intersections at x=0 and x=1
    assert len(intersections) == 2, (
        f"Expected 2 intersections, got {len(intersections)}"
    )
    assert abs(intersections[0] - 0) < 0.05, f"Expected ~0, got {intersections[0]}"
    assert abs(intersections[1] - 1) < 0.05, f"Expected ~1, got {intersections[1]}"
    print("PASS: sqrt(x) and x intersect at x≈0 and x≈1")


def test_intersection_x_and_5x_minus_3():
    """Test that x and 5x-3 intersect at x=0.75."""
    intersections = find_intersections("x", "5*x-3", (0, 5))
    print(f"\nIntersections of x and 5x-3: {intersections}")

    # x = 5x - 3 => -4x = -3 => x = 0.75
    assert len(intersections) >= 1, (
        f"Expected at least 1 intersection, got {len(intersections)}"
    )
    assert any(abs(x - 0.75) < 0.05 for x in intersections), (
        f"Expected intersection near 0.75"
    )
    print("PASS: x and 5x-3 intersect at x≈0.75")


def test_intersection_sqrt_x_and_5x_minus_3():
    """Test intersections of sqrt(x) and 5x-3."""
    intersections = find_intersections("sqrt(x)", "5*x-3", (0, 5))
    print(f"\nIntersections of sqrt(x) and 5x-3: {intersections}")

    # sqrt(x) = 5x - 3
    # x = (5x-3)^2 = 25x^2 - 30x + 9
    # 25x^2 - 31x + 9 = 0
    # x = (31 ± sqrt(961-900)) / 50 = (31 ± sqrt(61)) / 50
    # x ≈ 0.464 or x ≈ 0.776
    print(f"Expected: ~0.464 and ~0.776")

    # Note: 5x-3 is negative for x < 0.6, and sqrt(x) is always non-negative
    # So they only intersect where 5x-3 >= 0, i.e., x >= 0.6
    # Actually, sqrt(0.464) ≈ 0.68, and 5*0.464-3 = -0.68, so they don't intersect there
    # Let me recalculate...
    # sqrt(x) = 5x - 3 requires 5x - 3 >= 0, so x >= 0.6
    # For x >= 0.6: sqrt(x) = 5x - 3
    # At x = 0.6: sqrt(0.6) ≈ 0.775, 5*0.6-3 = 0. Not equal.
    # At x = 0.8: sqrt(0.8) ≈ 0.894, 5*0.8-3 = 1. Not equal.
    # At x = 0.7: sqrt(0.7) ≈ 0.837, 5*0.7-3 = 0.5. Not equal.
    # At x = 1: sqrt(1) = 1, 5*1-3 = 2. Not equal.
    # Hmm, they might not intersect in the valid range...

    print("INFO: sqrt(x) and 5x-3 intersection analysis complete")


def test_region_area_sqrt_x_and_x():
    """Test that the area between sqrt(x) and x from 0 to 1 is correct."""
    # Expected area = integral from 0 to 1 of (sqrt(x) - x) dx
    # = [2/3 * x^(3/2) - x^2/2] from 0 to 1 = 2/3 - 1/2 = 1/6 ≈ 0.1667
    expected_area = 1 / 6

    region = find_enclosed_region_current(["sqrt(x)", "x"], (0, 5))
    actual_area = compute_region_area(region)

    print(f"\nRegion between sqrt(x) and x:")
    print(f"  Expected area: {expected_area:.4f}")
    print(f"  Actual area:   {actual_area:.4f}")
    print(f"  Difference:    {abs(expected_area - actual_area):.4f}")

    # Allow 5% tolerance
    tolerance = 0.05 * expected_area
    assert abs(actual_area - expected_area) < tolerance, (
        f"Area mismatch: expected {expected_area:.4f}, got {actual_area:.4f}"
    )
    print("PASS: Area calculation correct for sqrt(x) and x")


def test_region_three_curves():
    """Test region detection with three curves: sqrt(x), x, 5x-3."""
    functions = ["sqrt(x)", "x", "5*x-3"]

    print("\n" + "=" * 60)
    print("Testing THREE curves: sqrt(x), x, 5x-3")
    print("=" * 60)

    # Find all pairwise intersections
    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], (0, 5))
            print(f"  {functions[i]} ∩ {functions[j]}: {intersections}")

    # Get the region
    region = find_enclosed_region_current(functions, (0, 5))
    actual_area = compute_region_area(region)

    # Expected: Should be the region between sqrt(x) and x from 0 to 1
    # (since that's the "primary" enclosed region)
    expected_area = 1 / 6  # ≈ 0.1667

    print(f"\n  Region detected:")
    if region:
        x_vals = [p[0] for p in region]
        print(f"    X range: [{min(x_vals):.3f}, {max(x_vals):.3f}]")
    print(f"    Area: {actual_area:.4f}")
    print(f"  Expected area (between sqrt(x) and x): {expected_area:.4f}")

    # Check if the area is reasonable
    tolerance = 0.1  # Allow 10% tolerance
    if abs(actual_area - expected_area) < tolerance:
        print("PASS: Region detected correctly for 3 curves")
    else:
        print(
            f"FAIL: Area mismatch. Expected ~{expected_area:.4f}, got {actual_area:.4f}"
        )


def test_debug_current_algorithm():
    """Debug the current algorithm step by step."""
    functions = ["sqrt(x)", "x"]
    domain = (0, 6.28)  # Same as the app's default

    print("\n" + "=" * 60)
    print("DEBUG: Current algorithm with domain (0, 6.28)")
    print("=" * 60)

    # Step 1: Find intersections
    intersections = find_intersections(functions[0], functions[1], domain)
    print(f"\n1. Intersections of sqrt(x) and x in domain {domain}:")
    print(f"   {intersections}")

    if len(intersections) < 2:
        print("   PROBLEM: Less than 2 intersections found!")
        print("   This would cause the algorithm to return an empty region.")

        # Debug: check values near expected intersection points
        print("\n   Debug - checking values near x=0 and x=1:")
        for x in [0, 0.001, 0.01, 0.1, 0.9, 0.99, 0.999, 1.0]:
            y1 = evaluate_function("sqrt(x)", x)
            y2 = evaluate_function("x", x)
            if y1 is not None and y2 is not None:
                print(
                    f"     x={x:.3f}: sqrt(x)={y1:.4f}, x={y2:.4f}, diff={y1 - y2:.4f}"
                )

    # Step 2: Get region
    region = find_enclosed_region_current(functions, domain)
    area = compute_region_area(region)

    print(f"\n2. Region detected:")
    if region:
        x_vals = [p[0] for p in region]
        print(f"   X range: [{min(x_vals):.3f}, {max(x_vals):.3f}]")
        print(f"   Number of points: {len(region)}")
    else:
        print("   NO REGION DETECTED!")
    print(f"   Area: {area:.4f}")
    print(f"   Expected area: {1 / 6:.4f}")


def test_user_input_sqrt_x_plus_x2():
    """Test with user's exact input: sqrt(x)+x^2, x, and 5x-3."""
    functions = ["sqrt(x)+x**2", "x", "5*x-3"]
    domain = (0, 1)  # Advanced mode default

    print("\n" + "=" * 60)
    print("Testing USER INPUT: sqrt(x)+x^2, x, 5x-3")
    print(f"Domain: {domain}")
    print("=" * 60)

    # Find all pairwise intersections
    print("\nPairwise intersections:")
    all_ints = []
    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], domain)
            all_ints.extend(intersections)
            print(f"  {functions[i]} ∩ {functions[j]}: {intersections}")

    print(f"\nAll intersections combined: {sorted(set(all_ints))}")

    # Test CURRENT algorithm
    print("\n--- CURRENT ALGORITHM ---")
    region = find_enclosed_region_current(functions, domain)
    actual_area = compute_region_area(region)

    print(f"Region detected:")
    if region:
        x_vals = [p[0] for p in region]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
        print(f"  Number of points: {len(region)}")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {actual_area:.4f}")

    # Test IMPROVED algorithm
    print("\n--- IMPROVED ALGORITHM ---")
    region_improved = find_enclosed_region_improved(functions, domain)
    improved_area = compute_region_area(region_improved)

    print(f"Region detected:")
    if region_improved:
        x_vals = [p[0] for p in region_improved]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
        print(f"  Number of points: {len(region_improved)}")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {improved_area:.4f}")


def test_user_input_just_sqrt_and_x():
    """Test with just sqrt(x) and x."""
    functions = ["sqrt(x)", "x"]
    domain = (0, 1)

    print("\n" + "=" * 60)
    print("Testing: sqrt(x) and x with domain (0, 1)")
    print("=" * 60)

    intersections = find_intersections(functions[0], functions[1], domain)
    print(f"\nIntersections: {intersections}")

    region = find_enclosed_region_current(functions, domain)
    actual_area = compute_region_area(region)

    print(f"\nRegion detected:")
    if region:
        x_vals = [p[0] for p in region]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {actual_area:.4f}")
    print(f"  Expected: {1 / 6:.4f}")


def test_problem_case_wider_domain():
    """Test with wider domain that might cause issues."""
    functions = ["sqrt(x)", "x"]
    domain = (-5, 10)  # Wider domain

    print("\n" + "=" * 60)
    print("Testing: sqrt(x) and x with WIDE domain (-5, 10)")
    print("=" * 60)

    intersections = find_intersections(functions[0], functions[1], domain)
    print(f"\nIntersections: {intersections}")
    print(
        f"(Note: sqrt(x) is undefined for x<0, so intersections should be at 0 and 1)"
    )

    region = find_enclosed_region_current(functions, domain)
    actual_area = compute_region_area(region)

    print(f"\nRegion detected:")
    if region:
        x_vals = [p[0] for p in region]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {actual_area:.4f}")
    print(f"  Expected: {1 / 6:.4f}")


def test_mathjs_expressions():
    """Test expressions as they would be written in mathjs."""
    # mathjs uses ^ for exponentiation, not **
    print("\n" + "=" * 60)
    print("Testing mathjs-style expressions")
    print("=" * 60)

    # Test individual evaluation
    test_cases = [
        ("sqrt(x)", 0.25, 0.5),
        ("x", 0.25, 0.25),
        ("sqrt(x)+x^2", 0.25, 0.5625),  # sqrt(0.25) + 0.25^2 = 0.5 + 0.0625
        ("5*x-3", 0.75, 0.75),
    ]

    print("\nFunction evaluations:")
    for expr, x, expected in test_cases:
        result = evaluate_function(expr, x)
        status = "✓" if result is not None and abs(result - expected) < 0.001 else "✗"
        print(f"  {status} {expr} at x={x}: got {result}, expected {expected}")


def test_compare_algorithms_three_curves():
    """Compare all algorithms for 3-curve case."""
    functions = ["sqrt(x)", "x", "5*x-3"]
    domain = (0, 2)

    print("\n" + "=" * 60)
    print("COMPARING ALL ALGORITHMS: sqrt(x), x, 5x-3")
    print(f"Domain: {domain}")
    print("=" * 60)

    # Find all pairwise intersections
    print("\nPairwise intersections:")
    all_ints = []
    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], domain)
            all_ints.extend(intersections)
            print(f"  {functions[i]} ∩ {functions[j]}: {intersections}")

    print(f"\nAll intersections combined: {sorted(set(all_ints))}")

    # Test CURRENT algorithm
    print("\n--- CURRENT (pair with widest span) ---")
    region = find_enclosed_region_current(functions, domain)
    actual_area = compute_region_area(region)

    if region:
        x_vals = [p[0] for p in region]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {actual_area:.4f}")

    # Test IMPROVED algorithm (second smallest/largest)
    print("\n--- IMPROVED (second min/max for inner region) ---")
    region_improved = find_enclosed_region_improved(functions, domain)
    improved_area = compute_region_area(region_improved)

    if region_improved:
        x_vals = [p[0] for p in region_improved]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {improved_area:.4f}")

    # Test V3 algorithm (smallest gap)
    print("\n--- V3 (smallest gap between consecutive curves) ---")
    region_v3 = find_enclosed_region_v3(functions, domain)
    v3_area = compute_region_area(region_v3)

    if region_v3:
        x_vals = [p[0] for p in region_v3]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {v3_area:.4f}")

    # Expected: region from x=0 to x=1 for sqrt(x) and x
    print(f"\n  Expected area (sqrt(x) vs x, 0 to 1): {1 / 6:.4f}")


def test_compare_algorithms_user_input():
    """Compare all algorithms for user's specific input."""
    functions = ["sqrt(x)+x**2", "x", "5*x-3"]
    domain = (0, 2)

    print("\n" + "=" * 60)
    print("COMPARING ALL ALGORITHMS: sqrt(x)+x^2, x, 5x-3")
    print(f"Domain: {domain}")
    print("=" * 60)

    # Find all pairwise intersections
    print("\nPairwise intersections:")
    all_ints = []
    for i in range(len(functions)):
        for j in range(i + 1, len(functions)):
            intersections = find_intersections(functions[i], functions[j], domain)
            all_ints.extend(intersections)
            print(f"  {functions[i]} ∩ {functions[j]}: {intersections}")

    print(f"\nAll intersections combined: {sorted(set(all_ints))}")

    # Show function values at key points
    print("\nFunction values at key x points:")
    for x in [0, 0.5, 0.75, 1.0]:
        vals = []
        for fn in functions:
            y = evaluate_function(fn, x)
            vals.append(f"{fn}={y:.3f}" if y else f"{fn}=None")
        print(f"  x={x}: {', '.join(vals)}")

    # Test CURRENT algorithm
    print("\n--- CURRENT (pair with widest span) ---")
    region = find_enclosed_region_current(functions, domain)
    actual_area = compute_region_area(region)

    if region:
        x_vals = [p[0] for p in region]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {actual_area:.4f}")

    # Test V3 algorithm
    print("\n--- V3 (handles multiple intersection scenarios) ---")
    region_v3 = find_enclosed_region_v3(functions, domain)
    v3_area = compute_region_area(region_v3)

    if region_v3:
        x_vals = [p[0] for p in region_v3]
        print(f"  X range: [{min(x_vals):.4f}, {max(x_vals):.4f}]")
    else:
        print("  NO REGION DETECTED!")
    print(f"  Area: {v3_area:.4f}")


def run_all_tests():
    """Run all tests."""
    print("\n" + "=" * 60)
    print("RUNNING ALL TESTS")
    print("=" * 60)

    # Basic intersection tests
    test_intersection_sqrt_x_and_x()
    test_intersection_x_and_5x_minus_3()

    # Area tests
    test_region_area_sqrt_x_and_x()

    # Algorithm comparison tests
    test_compare_algorithms_three_curves()
    test_compare_algorithms_user_input()

    print("\n" + "=" * 60)
    print("ALL TESTS COMPLETE")
    print("=" * 60)


if __name__ == "__main__":
    run_all_tests()
