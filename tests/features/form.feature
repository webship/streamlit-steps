@form
Feature: A form sends its values once, with its submit button

  Background:
    Given I am on "/new-order"
    And the app has finished running

  Scenario: Filling a form starts no run; sending it starts one
    Given I note how many times the app has run
    When I enter "Acme" in the "Customer" text box
    And I pick "Notebook" in the "Product" drop-down
    And I set the "Amount" number to "2"
    And I tick the "Rush order" box
    Then the app should not have run since then
    When I submit the form with the "Place order" button
    Then the app should have run 1 time since then
    And the app should show the success message "Order placed: 2 x Notebook for Acme."
    And the app should show the information message "Rush order: it ships today."
    And the "Customer" text box should hold "Acme"

  Scenario: The app refuses a form with a missing value
    When I submit the form with the "Place order" button
    Then the app should show the error message "Customer is required."
    And the app should show no success message

  Scenario: The app refuses an order it cannot fill
    When I enter "Acme" in the "Customer" text box
    And I pick "Backpack" in the "Product" drop-down
    And I submit the form with the "Place order" button
    Then the app should show the error message "Only 0 Backpack in stock."
    And the app should not show the success message "Order placed"
