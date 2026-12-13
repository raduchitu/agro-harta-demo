# Spec section 10, scenario E. Tickets cite the steps as E1 to E6, in this order.
# Remove @pending when every step works (epic 2).
@pending @epic-2
Feature: E - Insurance coverage

  Scenario: An administrator insures an uninsured parcel
    Given I am signed in as the administrator
    # E1
    When I activate the insurance coverage layer
    # E2
    Then insured and uninsured parcels have different colours and a legend explains them
    # E3
    When I select an uninsured parcel
    # E4
    And I add a policy for its whole area
    # E5
    And I save the policy
    # E6
    Then the parcel status is "Asigurată"
    And the insured area on the dashboard grows by the area of the parcel
